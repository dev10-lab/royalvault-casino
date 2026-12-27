from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from app.core.dependencies import require_moderator
from app.database.models import (
    Game,
    GameConfigurationVersion,
    GameResult,
    GameSession,
    GameStatistic,
    User,
    Wallet,
    WalletLedger,
)
from app.database.session import get_db

router = APIRouter(prefix="/analytics", tags=["Analytics"])


def _date_cutoff(range_key: str, start_date: str | None = None, end_date: str | None = None):
    now = datetime.now(timezone.utc)
    if range_key == "today":
        return now.replace(hour=0, minute=0, second=0, microsecond=0), now
    if range_key == "7d":
        return now - timedelta(days=7), now
    if range_key == "30d":
        return now - timedelta(days=30), now
    if range_key == "custom" and start_date:
        s = datetime.fromisoformat(start_date).replace(tzinfo=timezone.utc)
        e = datetime.fromisoformat(end_date).replace(tzinfo=timezone.utc) if end_date else now
        return s, e
    return now - timedelta(days=30), now


@router.get("/overview")
def get_analytics_overview(
    range_key: str = Query("30d", alias="range", pattern="^(today|7d|30d|custom)$"),
    start_date: str | None = Query(None),
    end_date: str | None = Query(None),
    _admin: User = Depends(require_moderator),
    db: Session = Depends(get_db),
):
    cutoff_start, cutoff_end = _date_cutoff(range_key, start_date, end_date)
    now = datetime.now(timezone.utc)
    day_ago = now - timedelta(days=1)
    month_ago = now - timedelta(days=30)

    total_users = db.query(func.count(User.id)).scalar() or 0
    active_users = db.query(func.count(User.id)).filter(User.is_active.is_(True)).scalar() or 0
    total_games = db.query(func.count(Game.id)).scalar() or 0
    active_games = db.query(func.count(Game.id)).filter(Game.is_active.is_(True)).scalar() or 0
    suspicious_users = db.query(func.count(User.id)).filter(User.suspicious_flag.is_(True)).scalar() or 0

    total_sessions = (
        db.query(func.count(GameSession.id))
        .filter(GameSession.created_at >= cutoff_start, GameSession.created_at <= cutoff_end)
        .scalar()
        or 0
    )

    dau = (
        db.query(func.count(func.distinct(GameSession.user_id)))
        .filter(GameSession.created_at >= day_ago)
        .scalar()
        or 0
    )
    mau = (
        db.query(func.count(func.distinct(GameSession.user_id)))
        .filter(GameSession.created_at >= month_ago)
        .scalar()
        or 0
    )

    coins_issued = (
        db.query(func.coalesce(func.sum(WalletLedger.amount), 0))
        .filter(WalletLedger.entry_type == "credit", WalletLedger.category != "game_payout")
        .scalar()
        or 0
    )
    coins_used = (
        db.query(func.coalesce(func.sum(GameSession.stake_coins), 0))
        .filter(GameSession.created_at >= cutoff_start, GameSession.created_at <= cutoff_end)
        .scalar()
        or 0
    )
    coins_paid_out = (
        db.query(func.coalesce(func.sum(GameSession.payout_coins), 0))
        .filter(GameSession.created_at >= cutoff_start, GameSession.created_at <= cutoff_end)
        .scalar()
        or 0
    )

    # Game-wise activity
    game_rows = (
        db.query(
            Game.id,
            Game.slug,
            Game.name,
            func.count(GameSession.id).label("sessions"),
            func.coalesce(func.sum(GameSession.stake_coins), 0).label("staked"),
            func.coalesce(func.sum(GameSession.payout_coins), 0).label("payout"),
        )
        .outerjoin(
            GameSession,
            (GameSession.game_id == Game.id)
            & (GameSession.created_at >= cutoff_start)
            & (GameSession.created_at <= cutoff_end),
        )
        .group_by(Game.id, Game.slug, Game.name)
        .all()
    )

    # Outcome distribution
    outcome_rows = (
        db.query(GameResult.outcome, func.count(GameResult.id))
        .join(GameSession, GameSession.id == GameResult.session_id)
        .filter(GameSession.created_at >= cutoff_start, GameSession.created_at <= cutoff_end)
        .group_by(GameResult.outcome)
        .all()
    )
    distribution = {"win": 0, "loss": 0, "push": 0}
    for out, cnt in outcome_rows:
        distribution[out] = int(cnt)

    # Probability theoretical vs actual observed
    prob_comparison = []
    for g in db.query(Game).order_by(Game.sort_order.asc()).all():
        active_ver = (
            db.query(GameConfigurationVersion)
            .filter(GameConfigurationVersion.game_id == g.id, GameConfigurationVersion.status == "active")
            .order_by(desc(GameConfigurationVersion.version_number))
            .first()
        )
        obs_total = (
            db.query(func.count(GameResult.id))
            .join(GameSession, GameSession.id == GameResult.session_id)
            .filter(GameSession.game_id == g.id)
            .scalar()
            or 0
        )
        obs_wins = (
            db.query(func.count(GameResult.id))
            .join(GameSession, GameSession.id == GameResult.session_id)
            .filter(GameSession.game_id == g.id, GameResult.outcome == "win")
            .scalar()
            or 0
        )
        prob_comparison.append(
            {
                "game_slug": g.slug,
                "game_name": g.name,
                "config_version": active_ver.version_number if active_ver else 1,
                "theoretical_user_win_prob": round((active_ver.user_win_probability if active_ver else 0.45) * 100, 2),
                "theoretical_system_win_prob": round((active_ver.system_win_probability if active_ver else 0.55) * 100, 2),
                "observed_sessions": int(obs_total),
                "observed_user_win_rate": round((obs_wins / obs_total) * 100, 2) if obs_total > 0 else 0.0,
            }
        )

    # Daily trend from game_statistics rollup
    cutoff_date_str = cutoff_start.strftime("%Y-%m-%d")
    daily_rows = (
        db.query(
            GameStatistic.stat_date,
            func.coalesce(func.sum(GameStatistic.total_sessions), 0).label("sessions"),
            func.coalesce(func.sum(GameStatistic.total_staked_coins), 0).label("staked"),
            func.coalesce(func.sum(GameStatistic.total_payout_coins), 0).label("payout"),
        )
        .filter(GameStatistic.stat_date >= cutoff_date_str)
        .group_by(GameStatistic.stat_date)
        .order_by(GameStatistic.stat_date.asc())
        .all()
    )

    total_wallet_supply = db.query(func.coalesce(func.sum(Wallet.balance), 0)).scalar() or 0

    return {
        "data_source": "real_database_metrics",
        "range": range_key,
        "kpis": {
            "total_users": int(total_users),
            "active_users": int(active_users),
            "total_games": int(total_games),
            "active_games": int(active_games),
            "total_sessions": int(total_sessions),
            "dau": int(dau),
            "mau": int(mau),
            "total_virtual_coins_issued": int(coins_issued),
            "total_virtual_coins_used": int(coins_used),
            "total_virtual_coins_paid_out": int(coins_paid_out),
            "total_wallet_supply": int(total_wallet_supply),
            "security_alerts": int(suspicious_users),
        },
        "game_activity": [
            {
                "slug": r.slug,
                "name": r.name,
                "sessions": int(r.sessions),
                "staked_coins": int(r.staked),
                "payout_coins": int(r.payout),
            }
            for r in game_rows
        ],
        "result_distribution": [
            {"name": "Wins", "value": distribution["win"]},
            {"name": "Losses", "value": distribution["loss"]},
            {"name": "Pushes", "value": distribution["push"]},
        ],
        "probability_comparison": prob_comparison,
        "daily_trend": [
            {
                "date": r.stat_date,
                "sessions": int(r.sessions),
                "staked_coins": int(r.staked),
                "payout_coins": int(r.payout),
            }
            for r in daily_rows
        ],
    }
