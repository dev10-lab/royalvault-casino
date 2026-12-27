import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field
from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from app.core.dependencies import get_user_roles, require_admin, require_moderator, require_super_admin
from app.core.security import utcnow
from app.database.models import (
    Achievement,
    AdminAuditLog,
    AppSetting,
    Game,
    GameConfiguration,
    GameConfigurationVersion,
    GameResult,
    GameSession,
    Notification,
    RNGAuditLog,
    Role,
    User,
    UserProfile,
    UserRole,
    Wallet,
    WalletLedger,
)
from app.database.session import get_db
from app.modules.wallet.service import apply_wallet_transaction, get_or_create_wallet

router = APIRouter(prefix="/admin", tags=["Admin Panel"])


def _log_audit(
    db: Session,
    *,
    admin_user: User,
    action: str,
    target_type: str,
    target_id: str | None = None,
    details: dict | None = None,
    request: Request | None = None,
):
    db.add(
        AdminAuditLog(
            admin_user_id=admin_user.id,
            action=action,
            target_type=target_type,
            target_id=target_id,
            details=details or {},
            ip_address=request.client.host if (request and request.client) else None,
        )
    )


# ---------------------------------------------------------------------------
# USER MANAGEMENT
# ---------------------------------------------------------------------------
@router.get("/users")
def list_users(
    search: str | None = Query(None),
    role: str | None = Query(None),
    status_filter: str | None = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    _admin: User = Depends(require_moderator),
    db: Session = Depends(get_db),
):
    q = db.query(User)
    if search:
        s = f"%{search.strip()}%"
        q = q.filter((User.username.ilike(s)) | (User.email.ilike(s)))
    if status_filter == "active":
        q = q.filter(User.is_active.is_(True))
    elif status_filter == "inactive":
        q = q.filter(User.is_active.is_(False))
    elif status_filter == "suspicious":
        q = q.filter(User.suspicious_flag.is_(True))

    if role:
        q = q.join(UserRole, UserRole.user_id == User.id).join(Role, Role.id == UserRole.role_id).filter(Role.name == role)

    total = q.count()
    users = q.order_by(desc(User.created_at)).offset((page - 1) * page_size).limit(page_size).all()

    items = []
    for u in users:
        w = db.query(Wallet).filter(Wallet.user_id == u.id).first()
        p = db.query(UserProfile).filter(UserProfile.user_id == u.id).first()
        items.append(
            {
                "id": u.id,
                "username": u.username,
                "email": u.email,
                "is_active": u.is_active,
                "is_email_verified": u.is_email_verified,
                "suspicious_flag": u.suspicious_flag,
                "roles": get_user_roles(db, u.id),
                "balance": w.balance if w else 0,
                "total_games_played": p.total_games_played if p else 0,
                "last_login_at": u.last_login_at.isoformat() if u.last_login_at else None,
                "created_at": u.created_at.isoformat(),
            }
        )

    return {"items": items, "total": total, "page": page, "page_size": page_size}


@router.get("/users/{user_id}")
def get_user_detail(user_id: str, _admin: User = Depends(require_moderator), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    w = get_or_create_wallet(db, user.id)
    sessions = (
        db.query(GameSession, Game, GameResult)
        .join(Game, Game.id == GameSession.game_id)
        .outerjoin(GameResult, GameResult.session_id == GameSession.id)
        .filter(GameSession.user_id == user.id)
        .order_by(desc(GameSession.created_at))
        .limit(20)
        .all()
    )
    ledger = (
        db.query(WalletLedger)
        .filter(WalletLedger.user_id == user.id)
        .order_by(desc(WalletLedger.created_at))
        .limit(20)
        .all()
    )
    return {
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "is_active": user.is_active,
            "suspicious_flag": user.suspicious_flag,
            "roles": get_user_roles(db, user.id),
            "balance": w.balance,
            "created_at": user.created_at.isoformat(),
            "last_login_at": user.last_login_at.isoformat() if user.last_login_at else None,
        },
        "recent_sessions": [
            {
                "id": s.id,
                "game_name": g.name,
                "stake_coins": s.stake_coins,
                "payout_coins": s.payout_coins,
                "outcome": r.outcome if r else "unknown",
                "config_version_number": s.config_version_number,
                "created_at": s.created_at.isoformat(),
            }
            for s, g, r in sessions
        ],
        "recent_ledger": [
            {
                "id": l.id,
                "entry_type": l.entry_type,
                "category": l.category,
                "amount": l.amount,
                "balance_after": l.balance_after,
                "description": l.description,
                "created_at": l.created_at.isoformat(),
            }
            for l in ledger
        ],
    }


class UpdateUserStatusRequest(BaseModel):
    is_active: bool | None = None
    suspicious_flag: bool | None = None


@router.patch("/users/{user_id}/status")
def update_user_status(
    user_id: str,
    payload: UpdateUserStatusRequest,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    if payload.is_active is not None:
        if user.id == admin_user.id and not payload.is_active:
            raise HTTPException(status_code=400, detail="You cannot deactivate your own admin account.")
        user.is_active = payload.is_active
    if payload.suspicious_flag is not None:
        user.suspicious_flag = payload.suspicious_flag

    _log_audit(
        db,
        admin_user=admin_user,
        action="USER_STATUS_UPDATED",
        target_type="user",
        target_id=user.id,
        details={"is_active": user.is_active, "suspicious_flag": user.suspicious_flag},
        request=request,
    )
    db.commit()
    return {"message": "User status updated.", "is_active": user.is_active, "suspicious_flag": user.suspicious_flag}


class UpdateUserRolesRequest(BaseModel):
    roles: list[str]


@router.put("/users/{user_id}/roles")
def update_user_roles(
    user_id: str,
    payload: UpdateUserRolesRequest,
    request: Request,
    admin_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    valid_roles = db.query(Role).filter(Role.name.in_(payload.roles)).all()
    if not valid_roles:
        raise HTTPException(status_code=400, detail="No valid roles specified.")

    db.query(UserRole).filter(UserRole.user_id == user.id).delete()
    for r in valid_roles:
        db.add(UserRole(user_id=user.id, role_id=r.id))

    _log_audit(
        db,
        admin_user=admin_user,
        action="USER_ROLES_UPDATED",
        target_type="user",
        target_id=user.id,
        details={"roles": [r.name for r in valid_roles]},
        request=request,
    )
    db.commit()
    return {"message": "Roles updated.", "roles": [r.name for r in valid_roles]}


# ---------------------------------------------------------------------------
# GAME MANAGEMENT
# ---------------------------------------------------------------------------
class CreateGameRequest(BaseModel):
    slug: str = Field(..., min_length=2, max_length=50)
    name: str = Field(..., min_length=2, max_length=100)
    category: str = Field(..., min_length=2, max_length=50)
    description: str
    rules_text: str
    min_coins: int = Field(10, ge=1)
    max_coins: int = Field(5000, ge=1)
    default_coins: int = Field(100, ge=1)
    user_win_probability: float = Field(0.45, ge=0.0, le=1.0)
    system_win_probability: float = Field(0.55, ge=0.0, le=1.0)
    rtp_percentage: float = Field(96.0, ge=50.0, le=100.0)


@router.get("/games")
def admin_list_games(_admin: User = Depends(require_moderator), db: Session = Depends(get_db)):
    games = db.query(Game).order_by(Game.sort_order.asc(), Game.name.asc()).all()
    result = []
    for g in games:
        cfg = db.query(GameConfiguration).filter(GameConfiguration.game_id == g.id).first()
        ver = None
        if cfg and cfg.active_version_id:
            ver = db.query(GameConfigurationVersion).filter(GameConfigurationVersion.id == cfg.active_version_id).first()
        sessions_count = db.query(func.count(GameSession.id)).filter(GameSession.game_id == g.id).scalar() or 0
        wins_count = (
            db.query(func.count(GameResult.id))
            .join(GameSession, GameSession.id == GameResult.session_id)
            .filter(GameSession.game_id == g.id, GameResult.outcome == "win")
            .scalar()
            or 0
        )
        result.append(
            {
                "id": g.id,
                "slug": g.slug,
                "name": g.name,
                "category": g.category,
                "description": g.description,
                "rules_text": g.rules_text,
                "is_active": g.is_active,
                "is_featured": g.is_featured,
                "min_coins": g.min_coins,
                "max_coins": g.max_coins,
                "default_coins": g.default_coins,
                "sessions_count": int(sessions_count),
                "wins_count": int(wins_count),
                "observed_win_rate": round((wins_count / sessions_count) * 100, 2) if sessions_count > 0 else 0.0,
                "active_version": ver.version_number if ver else 1,
                "user_win_probability": ver.user_win_probability if ver else 0.45,
                "system_win_probability": ver.system_win_probability if ver else 0.55,
                "rtp_percentage": ver.rtp_percentage if ver else 96.0,
            }
        )
    return {"games": result}


@router.post("/games", status_code=201)
def admin_create_game(
    payload: CreateGameRequest,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    slug = payload.slug.lower().strip()
    if db.query(Game).filter(Game.slug == slug).first():
        raise HTTPException(status_code=409, detail="Game with this slug already exists.")
    if payload.min_coins > payload.max_coins:
        raise HTTPException(status_code=400, detail="min_coins cannot exceed max_coins.")

    game = Game(
        slug=slug,
        name=payload.name.strip(),
        category=payload.category.strip(),
        description=payload.description.strip(),
        rules_text=payload.rules_text.strip(),
        min_coins=payload.min_coins,
        max_coins=payload.max_coins,
        default_coins=payload.default_coins,
        is_active=True,
    )
    db.add(game)
    db.flush()

    ver = GameConfigurationVersion(
        game_id=game.id,
        version_number=1,
        game_mode="standard",
        user_win_probability=payload.user_win_probability,
        system_win_probability=payload.system_win_probability,
        rtp_percentage=payload.rtp_percentage,
        status="active",
        change_reason="Initial game creation",
        created_by_user_id=admin_user.id,
    )
    db.add(ver)
    db.flush()

    db.add(
        GameConfiguration(
            game_id=game.id,
            active_version_id=ver.id,
            active_version_number=1,
            min_coins=payload.min_coins,
            max_coins=payload.max_coins,
            updated_by_user_id=admin_user.id,
        )
    )
    _log_audit(
        db,
        admin_user=admin_user,
        action="GAME_CREATED",
        target_type="game",
        target_id=game.id,
        details={"slug": slug, "name": payload.name},
        request=request,
    )
    db.commit()
    return {"message": "Game created.", "game_id": game.id, "slug": slug}


class UpdateGameRequest(BaseModel):
    name: str | None = None
    description: str | None = None
    rules_text: str | None = None
    is_active: bool | None = None
    is_featured: bool | None = None
    min_coins: int | None = Field(None, ge=1)
    max_coins: int | None = Field(None, ge=1)
    default_coins: int | None = Field(None, ge=1)


@router.put("/games/{game_id}")
def admin_update_game(
    game_id: str,
    payload: UpdateGameRequest,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    game = db.query(Game).filter(Game.id == game_id).first()
    if not game:
        raise HTTPException(status_code=404, detail="Game not found.")
    for field in ("name", "description", "rules_text", "is_active", "is_featured", "min_coins", "max_coins", "default_coins"):
        val = getattr(payload, field)
        if val is not None:
            setattr(game, field, val)
    if game.min_coins > game.max_coins:
        raise HTTPException(status_code=400, detail="min_coins cannot exceed max_coins.")

    cfg = db.query(GameConfiguration).filter(GameConfiguration.game_id == game.id).first()
    if cfg:
        cfg.min_coins = game.min_coins
        cfg.max_coins = game.max_coins
        cfg.updated_by_user_id = admin_user.id

    _log_audit(
        db,
        admin_user=admin_user,
        action="GAME_UPDATED",
        target_type="game",
        target_id=game.id,
        details=payload.model_dump(exclude_none=True),
        request=request,
    )
    db.commit()
    return {"message": "Game updated successfully."}


# ---------------------------------------------------------------------------
# PROBABILITY CONFIGURATION (Versioned, Immutable History)
# ---------------------------------------------------------------------------
@router.get("/probabilities")
def list_probability_versions(
    game_id: str | None = Query(None),
    _admin: User = Depends(require_moderator),
    db: Session = Depends(get_db),
):
    q = db.query(GameConfigurationVersion, Game).join(Game, Game.id == GameConfigurationVersion.game_id)
    if game_id:
        q = q.filter(GameConfigurationVersion.game_id == game_id)
    rows = q.order_by(Game.sort_order.asc(), desc(GameConfigurationVersion.version_number)).all()

    items = []
    for v, g in rows:
        obs_total = (
            db.query(func.count(GameResult.id))
            .join(GameSession, GameSession.id == GameResult.session_id)
            .filter(GameSession.config_version_id == v.id)
            .scalar()
            or 0
        )
        obs_wins = (
            db.query(func.count(GameResult.id))
            .join(GameSession, GameSession.id == GameResult.session_id)
            .filter(GameSession.config_version_id == v.id, GameResult.outcome == "win")
            .scalar()
            or 0
        )
        items.append(
            {
                "id": v.id,
                "game_id": g.id,
                "game_slug": g.slug,
                "game_name": g.name,
                "game_mode": v.game_mode,
                "version_number": v.version_number,
                "user_win_probability": v.user_win_probability,
                "system_win_probability": v.system_win_probability,
                "draw_probability": v.draw_probability,
                "rtp_percentage": v.rtp_percentage,
                "status": v.status,
                "effective_date": v.effective_date.isoformat(),
                "change_reason": v.change_reason,
                "observed_sessions": int(obs_total),
                "observed_user_win_rate": round((obs_wins / obs_total) * 100, 2) if obs_total > 0 else 0.0,
                "created_at": v.created_at.isoformat(),
            }
        )
    return {"versions": items}


class CreateProbabilityVersionRequest(BaseModel):
    game_id: str
    game_mode: str = "standard"
    user_win_probability: float = Field(..., ge=0.0, le=1.0)
    system_win_probability: float = Field(..., ge=0.0, le=1.0)
    draw_probability: float = Field(0.0, ge=0.0, le=1.0)
    rtp_percentage: float = Field(..., ge=50.0, le=100.0)
    change_reason: str = Field(..., min_length=3, max_length=255)


@router.post("/probabilities", status_code=201)
def create_probability_version(
    payload: CreateProbabilityVersionRequest,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    game = db.query(Game).filter(Game.id == payload.game_id).first()
    if not game:
        raise HTTPException(status_code=404, detail="Game not found.")
    total_p = payload.user_win_probability + payload.system_win_probability + payload.draw_probability
    if abs(total_p - 1.0) > 0.01:
        raise HTTPException(
            status_code=400,
            detail=f"Probabilities must sum to 1.0 (currently {total_p:.4f}).",
        )

    latest = (
        db.query(GameConfigurationVersion)
        .filter(GameConfigurationVersion.game_id == game.id)
        .order_by(desc(GameConfigurationVersion.version_number))
        .first()
    )
    next_ver = (latest.version_number + 1) if latest else 1

    # Archive previous active versions (never delete or modify existing sessions)
    db.query(GameConfigurationVersion).filter(
        GameConfigurationVersion.game_id == game.id,
        GameConfigurationVersion.status == "active",
    ).update({"status": "archived"})

    ver = GameConfigurationVersion(
        game_id=game.id,
        version_number=next_ver,
        game_mode=payload.game_mode,
        user_win_probability=round(payload.user_win_probability, 4),
        system_win_probability=round(payload.system_win_probability, 4),
        draw_probability=round(payload.draw_probability, 4),
        rtp_percentage=round(payload.rtp_percentage, 2),
        status="active",
        effective_date=utcnow(),
        change_reason=payload.change_reason.strip(),
        created_by_user_id=admin_user.id,
    )
    db.add(ver)
    db.flush()

    cfg = db.query(GameConfiguration).filter(GameConfiguration.game_id == game.id).first()
    if cfg:
        cfg.active_version_id = ver.id
        cfg.active_version_number = next_ver
        cfg.game_mode = payload.game_mode
        cfg.updated_by_user_id = admin_user.id

    _log_audit(
        db,
        admin_user=admin_user,
        action="PROBABILITY_CONFIG_VERSIONED",
        target_type="game_configuration_version",
        target_id=ver.id,
        details={
            "game_slug": game.slug,
            "version_number": next_ver,
            "user_win_probability": ver.user_win_probability,
            "system_win_probability": ver.system_win_probability,
            "rtp_percentage": ver.rtp_percentage,
            "reason": payload.change_reason,
        },
        request=request,
    )
    db.commit()
    return {
        "message": f"Created version v{next_ver} for {game.name}. Previous sessions remain linked to their original version.",
        "version_id": ver.id,
        "version_number": next_ver,
    }


# ---------------------------------------------------------------------------
# VIRTUAL WALLET ADMIN ADJUSTMENTS
# ---------------------------------------------------------------------------
class WalletAdjustRequest(BaseModel):
    user_id: str
    entry_type: str = Field(..., pattern="^(credit|debit)$")
    amount: int = Field(..., gt=0, le=1_000_000)
    category: str = Field("admin_credit")
    reason: str = Field(..., min_length=3, max_length=255)
    idempotency_key: str | None = None


@router.post("/wallets/adjust")
def admin_adjust_wallet(
    payload: WalletAdjustRequest,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    target_user = db.query(User).filter(User.id == payload.user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="Target user not found.")

    idem = payload.idempotency_key or f"admin-adj-{admin_user.id}-{uuid.uuid4()}"
    cat = "admin_credit" if payload.entry_type == "credit" else "admin_debit"
    if payload.category in ("promo_reward", "admin_credit", "admin_debit"):
        cat = payload.category

    wallet, entry, created = apply_wallet_transaction(
        db,
        user_id=target_user.id,
        entry_type=payload.entry_type,
        amount=payload.amount,
        category=cat,
        idempotency_key=idem,
        description=f"Admin adjustment: {payload.reason}",
        reference_type="admin",
        reference_id=admin_user.id,
    )

    if created:
        db.add(
            Notification(
                user_id=target_user.id,
                title="Virtual Wallet Updated",
                message=f"An admin {payload.entry_type}ed {payload.amount:,} virtual coins. Reason: {payload.reason}",
                notification_type="reward" if payload.entry_type == "credit" else "system",
            )
        )
        _log_audit(
            db,
            admin_user=admin_user,
            action="WALLET_ADJUSTED",
            target_type="wallet",
            target_id=wallet.id,
            details={
                "target_user_id": target_user.id,
                "entry_type": payload.entry_type,
                "amount": payload.amount,
                "category": cat,
                "reason": payload.reason,
                "new_balance": wallet.balance,
            },
            request=request,
        )
    db.commit()
    return {
        "message": "Wallet adjusted successfully." if created else "Duplicate adjustment ignored (idempotent).",
        "new_balance": wallet.balance,
        "ledger_id": entry.id,
        "idempotent_replay": not created,
    }


@router.get("/wallets/ledger")
def admin_list_ledger(
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    _admin: User = Depends(require_moderator),
    db: Session = Depends(get_db),
):
    total = db.query(WalletLedger).count()
    rows = (
        db.query(WalletLedger, User.username)
        .join(User, User.id == WalletLedger.user_id)
        .order_by(desc(WalletLedger.created_at))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return {
        "total": total,
        "items": [
            {
                "id": l.id,
                "username": uname,
                "entry_type": l.entry_type,
                "category": l.category,
                "amount": l.amount,
                "balance_before": l.balance_before,
                "balance_after": l.balance_after,
                "description": l.description,
                "created_at": l.created_at.isoformat(),
            }
            for l, uname in rows
        ],
    }


# ---------------------------------------------------------------------------
# REWARDS, AUDIT LOGS, ROLES & SETTINGS
# ---------------------------------------------------------------------------
@router.get("/rewards")
def admin_list_rewards(_admin: User = Depends(require_moderator), db: Session = Depends(get_db)):
    achievements = db.query(Achievement).all()
    return {
        "achievements": [
            {
                "id": a.id,
                "code": a.code,
                "title": a.title,
                "description": a.description,
                "reward_coins": a.reward_coins,
                "criteria_type": a.criteria_type,
                "criteria_value": a.criteria_value,
            }
            for a in achievements
        ]
    }


@router.get("/audit-logs")
def admin_list_audit_logs(
    page: int = Query(1, ge=1),
    page_size: int = Query(30, ge=1, le=100),
    _admin: User = Depends(require_moderator),
    db: Session = Depends(get_db),
):
    total = db.query(AdminAuditLog).count()
    rows = (
        db.query(AdminAuditLog, User.username)
        .outerjoin(User, User.id == AdminAuditLog.admin_user_id)
        .order_by(desc(AdminAuditLog.created_at))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return {
        "total": total,
        "items": [
            {
                "id": log.id,
                "admin_username": uname or "system",
                "action": log.action,
                "target_type": log.target_type,
                "target_id": log.target_id,
                "details": log.details,
                "ip_address": log.ip_address,
                "created_at": log.created_at.isoformat(),
            }
            for log, uname in rows
        ],
    }


@router.get("/rng-audit-logs")
def admin_list_rng_logs(
    limit: int = Query(30, ge=1, le=100),
    _admin: User = Depends(require_moderator),
    db: Session = Depends(get_db),
):
    rows = db.query(RNGAuditLog).order_by(desc(RNGAuditLog.created_at)).limit(limit).all()
    return {
        "items": [
            {
                "id": r.id,
                "session_id": r.session_id,
                "game_slug": r.game_slug,
                "rng_method": r.rng_method,
                "commitment_hash": r.commitment_hash,
                "nonce": r.nonce,
                "disclosed_config_version": r.disclosed_config_version,
                "created_at": r.created_at.isoformat(),
            }
            for r in rows
        ]
    }


@router.get("/roles")
def admin_list_roles(_admin: User = Depends(require_moderator), db: Session = Depends(get_db)):
    roles = db.query(Role).all()
    return {
        "roles": [
            {
                "id": r.id,
                "name": r.name,
                "display_name": r.display_name,
                "description": r.description,
                "permissions": r.permissions,
                "user_count": db.query(UserRole).filter(UserRole.role_id == r.id).count(),
            }
            for r in roles
        ]
    }


@router.get("/settings")
def admin_get_settings(_admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    items = db.query(AppSetting).all()
    return {
        "settings": [
            {
                "key": s.key,
                "value": s.value,
                "description": s.description,
                "is_public": s.is_public,
                "updated_at": s.updated_at.isoformat(),
            }
            for s in items
        ]
    }


class UpdateSettingRequest(BaseModel):
    value: dict


@router.put("/settings/{key}")
def admin_update_setting(
    key: str,
    payload: UpdateSettingRequest,
    request: Request,
    admin_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    if key == "crypto_boundary":
        raise HTTPException(
            status_code=403,
            detail="Crypto and real-money payments are permanently locked off for this social casino platform.",
        )
    setting = db.query(AppSetting).filter(AppSetting.key == key).first()
    if not setting:
        raise HTTPException(status_code=404, detail="Setting not found.")
    setting.value = payload.value
    setting.updated_by_user_id = admin_user.id
    _log_audit(
        db,
        admin_user=admin_user,
        action="SETTING_UPDATED",
        target_type="app_setting",
        target_id=key,
        details={"value": payload.value},
        request=request,
    )
    db.commit()
    return {"message": f"Setting '{key}' updated."}
