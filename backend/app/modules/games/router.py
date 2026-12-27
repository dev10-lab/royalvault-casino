import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.core.security import utcnow
from app.database.models import (
    AppSetting,
    Game,
    GameConfiguration,
    GameConfigurationVersion,
    GameResult,
    GameSession,
    GameStatistic,
    LeaderboardEntry,
    RNGAuditLog,
    User,
    UserProfile,
)
from app.database.session import get_db
from app.modules.games.engines.games_engine import GAME_ENGINES
from app.modules.wallet.service import apply_wallet_transaction

router = APIRouter(prefix="/games", tags=["Games"])


class PlayGameRequest(BaseModel):
    stake_coins: int = Field(..., gt=0, le=100_000)
    client_input: dict = Field(default_factory=dict)
    idempotency_key: str | None = Field(None, max_length=120)


def _serialize_game(db: Session, game: Game) -> dict:
    config = db.query(GameConfiguration).filter(GameConfiguration.game_id == game.id).first()
    active_version = None
    if config and config.active_version_id:
        active_version = (
            db.query(GameConfigurationVersion)
            .filter(GameConfigurationVersion.id == config.active_version_id)
            .first()
        )
    if not active_version:
        active_version = (
            db.query(GameConfigurationVersion)
            .filter(GameConfigurationVersion.game_id == game.id, GameConfigurationVersion.status == "active")
            .order_by(desc(GameConfigurationVersion.version_number))
            .first()
        )

    return {
        "id": game.id,
        "slug": game.slug,
        "name": game.name,
        "category": game.category,
        "description": game.description,
        "rules_text": game.rules_text,
        "thumbnail_url": game.thumbnail_url,
        "is_active": game.is_active,
        "is_featured": game.is_featured,
        "min_coins": game.min_coins,
        "max_coins": game.max_coins,
        "default_coins": game.default_coins,
        "probability": {
            "version_number": active_version.version_number if active_version else 1,
            "game_mode": active_version.game_mode if active_version else "standard",
            "user_win_probability": active_version.user_win_probability if active_version else 0.45,
            "system_win_probability": active_version.system_win_probability if active_version else 0.55,
            "draw_probability": active_version.draw_probability if active_version else 0.0,
            "rtp_percentage": active_version.rtp_percentage if active_version else 96.0,
            "effective_date": active_version.effective_date.isoformat() if active_version else None,
        },
        "max_payout_multiplier": config.max_payout_multiplier if config else 10.0,
    }


@router.get("")
def list_games(
    category: str | None = Query(None),
    include_inactive: bool = Query(False),
    db: Session = Depends(get_db),
):
    q = db.query(Game)
    if not include_inactive:
        q = q.filter(Game.is_active.is_(True))
    if category and category.lower() != "all":
        q = q.filter(Game.category.ilike(category))
    games = q.order_by(Game.sort_order.asc(), Game.name.asc()).all()
    return {"games": [_serialize_game(db, g) for g in games]}


@router.get("/history/me")
def get_my_game_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    game_slug: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = (
        db.query(GameSession, Game, GameResult)
        .join(Game, Game.id == GameSession.game_id)
        .outerjoin(GameResult, GameResult.session_id == GameSession.id)
        .filter(GameSession.user_id == current_user.id)
    )
    if game_slug:
        q = q.filter(Game.slug == game_slug)

    total = q.count()
    rows = q.order_by(desc(GameSession.created_at)).offset((page - 1) * page_size).limit(page_size).all()
    return {
        "items": [
            {
                "session_id": s.id,
                "game_slug": g.slug,
                "game_name": g.name,
                "stake_coins": s.stake_coins,
                "payout_coins": s.payout_coins,
                "net_coins": s.net_coins,
                "config_version_number": s.config_version_number,
                "outcome": r.outcome if r else "unknown",
                "multiplier": r.multiplier if r else 0.0,
                "result_payload": r.result_payload if r else {},
                "fairness_hash": r.fairness_hash if r else None,
                "disclosed_user_win_prob": r.disclosed_user_win_prob if r else None,
                "created_at": s.created_at.isoformat(),
            }
            for s, g, r in rows
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


@router.get("/{slug}")
def get_game_detail(slug: str, db: Session = Depends(get_db)):
    game = db.query(Game).filter(Game.slug == slug).first()
    if not game:
        raise HTTPException(status_code=404, detail="Game not found.")
    return _serialize_game(db, game)


@router.post("/{slug}/play")
def play_game(
    slug: str,
    payload: PlayGameRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Check maintenance mode
    maint = db.query(AppSetting).filter(AppSetting.key == "maintenance_mode").first()
    if maint and isinstance(maint.value, dict) and maint.value.get("enabled"):
        raise HTTPException(status_code=503, detail="Platform is currently in maintenance mode.")

    game = db.query(Game).filter(Game.slug == slug).first()
    if not game:
        raise HTTPException(status_code=404, detail="Game not found.")
    if not game.is_active:
        raise HTTPException(status_code=400, detail="This game is currently deactivated.")

    engine_fn = GAME_ENGINES.get(slug)
    if not engine_fn:
        raise HTTPException(status_code=400, detail="Game engine not available for this game.")

    if payload.stake_coins < game.min_coins or payload.stake_coins > game.max_coins:
        raise HTTPException(
            status_code=400,
            detail=f"Virtual coin stake must be between {game.min_coins} and {game.max_coins}.",
        )

    idem_key = payload.idempotency_key or f"play-{current_user.id}-{slug}-{uuid.uuid4()}"

    # Return cached session if idempotency key already processed
    existing_session = db.query(GameSession).filter(GameSession.idempotency_key == idem_key).first()
    if existing_session:
        res = db.query(GameResult).filter(GameResult.session_id == existing_session.id).first()
        from app.modules.wallet.service import get_or_create_wallet

        w = get_or_create_wallet(db, current_user.id)
        return {
            "session_id": existing_session.id,
            "game_slug": slug,
            "stake_coins": existing_session.stake_coins,
            "payout_coins": existing_session.payout_coins,
            "net_coins": existing_session.net_coins,
            "balance": w.balance,
            "outcome": res.outcome if res else "unknown",
            "multiplier": res.multiplier if res else 0.0,
            "result_payload": res.result_payload if res else {},
            "fairness_hash": res.fairness_hash if res else None,
            "verification_nonce": res.verification_nonce if res else None,
            "config_version_number": existing_session.config_version_number,
            "idempotent_replay": True,
        }

    # Fetch active probability version
    config = db.query(GameConfiguration).filter(GameConfiguration.game_id == game.id).first()
    version = None
    if config and config.active_version_id:
        version = (
            db.query(GameConfigurationVersion)
            .filter(GameConfigurationVersion.id == config.active_version_id)
            .first()
        )
    if not version:
        version = (
            db.query(GameConfigurationVersion)
            .filter(GameConfigurationVersion.game_id == game.id, GameConfigurationVersion.status == "active")
            .order_by(desc(GameConfigurationVersion.version_number))
            .first()
        )

    config_version_num = version.version_number if version else 1
    disclosed_user_prob = version.user_win_probability if version else 0.45
    disclosed_sys_prob = version.system_win_probability if version else 0.55

    # Run server-side CSPRNG engine BEFORE mutating ledger to catch invalid inputs early
    try:
        engine_result = engine_fn(payload.stake_coins, payload.client_input, version.parameters if version else {})
    except (ValueError, TypeError) as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    # Atomic debit stake
    wallet, _debit_entry, _ = apply_wallet_transaction(
        db,
        user_id=current_user.id,
        entry_type="debit",
        amount=payload.stake_coins,
        category="game_stake",
        idempotency_key=f"{idem_key}:debit",
        description=f"Virtual coin stake — {game.name}",
        reference_type="game",
        reference_id=game.slug,
    )

    now = utcnow()
    session_obj = GameSession(
        user_id=current_user.id,
        game_id=game.id,
        config_version_id=version.id if version else None,
        config_version_number=config_version_num,
        stake_coins=payload.stake_coins,
        payout_coins=engine_result["payout_coins"],
        net_coins=engine_result["payout_coins"] - payload.stake_coins,
        status="completed",
        idempotency_key=idem_key,
        client_input=payload.client_input,
        created_at=now,
        completed_at=now,
    )
    db.add(session_obj)
    db.flush()

    # Atomic credit payout if > 0
    if engine_result["payout_coins"] > 0:
        wallet, _credit_entry, _ = apply_wallet_transaction(
            db,
            user_id=current_user.id,
            entry_type="credit",
            amount=engine_result["payout_coins"],
            category="game_payout",
            idempotency_key=f"{idem_key}:payout",
            description=f"Virtual coin payout — {game.name} ({engine_result['multiplier']}x)",
            reference_type="game_session",
            reference_id=session_obj.id,
        )

    result_obj = GameResult(
        session_id=session_obj.id,
        outcome=engine_result["outcome"],
        multiplier=engine_result["multiplier"],
        result_payload=engine_result["result_payload"],
        fairness_hash=engine_result["fairness_hash"],
        verification_nonce=engine_result["verification_nonce"],
        disclosed_user_win_prob=disclosed_user_prob,
        disclosed_system_win_prob=disclosed_sys_prob,
    )
    db.add(result_obj)

    db.add(
        RNGAuditLog(
            session_id=session_obj.id,
            game_slug=game.slug,
            rng_method="python_secrets_csprng",
            commitment_hash=engine_result["fairness_hash"],
            nonce=engine_result["verification_nonce"],
            disclosed_config_version=config_version_num,
        )
    )

    # Update profile stats
    profile = db.query(UserProfile).filter(UserProfile.user_id == current_user.id).first()
    if profile:
        profile.total_games_played += 1
        if engine_result["outcome"] == "win":
            profile.total_wins += 1
            profile.current_streak += 1
            profile.best_streak = max(profile.best_streak, profile.current_streak)
        elif engine_result["outcome"] == "loss":
            profile.current_streak = 0

    # Update daily game statistics rollup (avoids heavy analytics queries on free tier)
    today_str = now.strftime("%Y-%m-%d")
    stat = (
        db.query(GameStatistic)
        .filter(GameStatistic.game_id == game.id, GameStatistic.stat_date == today_str)
        .first()
    )
    if not stat:
        stat = GameStatistic(game_id=game.id, stat_date=today_str)
        db.add(stat)
        db.flush()
    stat.total_sessions += 1
    stat.total_staked_coins += payload.stake_coins
    stat.total_payout_coins += engine_result["payout_coins"]
    if engine_result["outcome"] == "win":
        stat.win_count += 1
    elif engine_result["outcome"] == "loss":
        stat.loss_count += 1
    else:
        stat.push_count += 1

    # Update leaderboard entry (all_time, monthly, weekly)
    net = engine_result["payout_coins"] - payload.stake_coins
    for period in ("all_time", "monthly", "weekly"):
        lb = (
            db.query(LeaderboardEntry)
            .filter(LeaderboardEntry.user_id == current_user.id, LeaderboardEntry.period == period)
            .first()
        )
        if not lb:
            lb = LeaderboardEntry(user_id=current_user.id, period=period)
            db.add(lb)
            db.flush()
        lb.total_sessions += 1
        if engine_result["outcome"] == "win":
            lb.total_wins += 1
        lb.total_wagered_coins += payload.stake_coins
        lb.total_won_coins += engine_result["payout_coins"]
        lb.net_profit_coins += net

    db.commit()

    return {
        "session_id": session_obj.id,
        "game_slug": slug,
        "game_name": game.name,
        "stake_coins": payload.stake_coins,
        "payout_coins": engine_result["payout_coins"],
        "net_coins": net,
        "balance": wallet.balance,
        "outcome": engine_result["outcome"],
        "multiplier": engine_result["multiplier"],
        "result_payload": engine_result["result_payload"],
        "fairness_hash": engine_result["fairness_hash"],
        "verification_nonce": engine_result["verification_nonce"],
        "config_version_number": config_version_num,
        "disclosed_user_win_prob": disclosed_user_prob,
        "disclosed_system_win_prob": disclosed_sys_prob,
        "idempotent_replay": False,
    }
