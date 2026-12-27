from datetime import timedelta
import re
from fastapi import APIRouter, Depends, HTTPException, Request, status
import jwt
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.dependencies import get_current_user, get_user_roles
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    generate_opaque_token,
    hash_password,
    hash_token,
    utcnow,
    verify_password,
)
from app.database.models import Notification, Role, User, UserProfile, UserRole, UserSession
from app.database.session import get_db
from app.modules.wallet.service import apply_wallet_transaction, get_or_create_wallet

router = APIRouter(prefix="/auth", tags=["Authentication"])
settings = get_settings()

USERNAME_RE = re.compile(r"^[a-zA-Z0-9_]{3,30}$")


class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=30)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str = Field(..., min_length=8, max_length=128)
    terms_accepted: bool


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=2, max_length=255)  # username or email
    password: str = Field(..., min_length=1, max_length=128)


class RefreshRequest(BaseModel):
    refresh_token: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str = Field(..., min_length=8, max_length=128)


class VerifyEmailRequest(BaseModel):
    token: str


def _serialize_user(db: Session, user: User) -> dict:
    roles = get_user_roles(db, user.id)
    wallet = get_or_create_wallet(db, user.id)
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "is_active": user.is_active,
        "is_email_verified": user.is_email_verified,
        "roles": roles,
        "balance": wallet.balance,
        "display_name": profile.display_name if profile else user.username,
        "avatar_url": profile.avatar_url if profile else None,
        "created_at": user.created_at.isoformat(),
    }


def _issue_session(db: Session, user: User, request: Request) -> dict:
    roles = get_user_roles(db, user.id)
    session = UserSession(
        user_id=user.id,
        refresh_token_hash="pending",
        ip_address=request.client.host if request.client else None,
        user_agent=(request.headers.get("user-agent") or "")[:250],
        expires_at=utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
    )
    db.add(session)
    db.flush()

    refresh_token, exp = create_refresh_token(user.id, session.id)
    session.refresh_token_hash = hash_token(refresh_token)
    session.expires_at = exp

    access_token = create_access_token(user.id, roles, session_id=session.id)
    user.last_login_at = utcnow()
    db.commit()

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": _serialize_user(db, user),
    }


@router.get("/providers")
def get_auth_providers():
    return {
        "email_password": True,
        "google_oauth": {
            "enabled": settings.GOOGLE_OAUTH_ENABLED,
            "message": "Optional Google login is disabled until OAuth credentials are configured."
            if not settings.GOOGLE_OAUTH_ENABLED
            else "Google login enabled.",
        },
    }


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    if not payload.terms_accepted:
        raise HTTPException(status_code=400, detail="You must accept the terms of service to register.")
    if payload.password != payload.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match.")
    if not USERNAME_RE.match(payload.username):
        raise HTTPException(
            status_code=400,
            detail="Username must be 3-30 characters and contain only letters, numbers, and underscores.",
        )

    email_norm = payload.email.lower().strip()
    username_norm = payload.username.strip()

    if db.query(User).filter(User.email == email_norm).first():
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    if db.query(User).filter(User.username == username_norm).first():
        raise HTTPException(status_code=409, detail="This username is already taken.")

    verify_token = generate_opaque_token(24)
    user = User(
        username=username_norm,
        email=email_norm,
        password_hash=hash_password(payload.password),
        is_active=True,
        is_email_verified=False,
        email_verification_token_hash=hash_token(verify_token),
        terms_accepted_at=utcnow(),
    )
    db.add(user)
    db.flush()

    user_role = db.query(Role).filter(Role.name == "user").first()
    if user_role:
        db.add(UserRole(user_id=user.id, role_id=user_role.id))

    db.add(UserProfile(user_id=user.id, display_name=username_norm))
    get_or_create_wallet(db, user.id)

    # Atomic welcome bonus credit
    apply_wallet_transaction(
        db,
        user_id=user.id,
        entry_type="credit",
        amount=settings.WELCOME_BONUS_COINS,
        category="welcome_bonus",
        idempotency_key=f"welcome-bonus-{user.id}",
        description=f"Welcome bonus: {settings.WELCOME_BONUS_COINS:,} free virtual coins",
        reference_type="registration",
        reference_id=user.id,
    )

    db.add(
        Notification(
            user_id=user.id,
            title="Welcome to RoyalVault!",
            message=f"You received {settings.WELCOME_BONUS_COINS:,} free virtual coins. Virtual coins have no monetary value.",
            notification_type="reward",
        )
    )

    session_data = _issue_session(db, user, request)
    # In free-tier deployments without SMTP, expose verification token in non-production for easy testing
    if settings.ENVIRONMENT != "production":
        session_data["dev_verification_token"] = verify_token
    return session_data


@router.post("/login")
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    ident = payload.identifier.strip()
    user = db.query(User).filter((User.email == ident.lower()) | (User.username == ident)).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials.")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account has been deactivated by an administrator.")
    return _issue_session(db, user, request)


@router.post("/refresh")
def refresh_tokens(payload: RefreshRequest, db: Session = Depends(get_db)):
    try:
        decoded = decode_token(payload.refresh_token)
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired refresh token.")

    if decoded.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid token type.")

    token_h = hash_token(payload.refresh_token)
    session = db.query(UserSession).filter(UserSession.refresh_token_hash == token_h).first()
    if not session or session.is_revoked:
        raise HTTPException(status_code=401, detail="Session revoked or not found.")

    user = db.query(User).filter(User.id == session.user_id).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=403, detail="User unavailable.")

    new_refresh, exp = create_refresh_token(user.id, session.id)
    session.refresh_token_hash = hash_token(new_refresh)
    session.expires_at = exp
    session.last_active_at = utcnow()
    db.commit()

    roles = get_user_roles(db, user.id)
    access_token = create_access_token(user.id, roles, session_id=session.id)
    return {
        "access_token": access_token,
        "refresh_token": new_refresh,
        "token_type": "bearer",
        "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": _serialize_user(db, user),
    }


@router.post("/logout")
def logout(
    payload: RefreshRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload and payload.refresh_token:
        token_h = hash_token(payload.refresh_token)
        session = (
            db.query(UserSession)
            .filter(UserSession.refresh_token_hash == token_h, UserSession.user_id == current_user.id)
            .first()
        )
        if session:
            session.is_revoked = True
            db.commit()
    return {"message": "Logged out successfully."}


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    response = {"message": "If an account exists for that email, a password reset link has been generated."}
    if user:
        token = generate_opaque_token(24)
        user.password_reset_token_hash = hash_token(token)
        user.password_reset_expires_at = utcnow() + timedelta(hours=1)
        db.commit()
        if settings.ENVIRONMENT != "production":
            response["dev_reset_token"] = token
    return response


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    if payload.new_password != payload.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match.")

    token_h = hash_token(payload.token)
    user = db.query(User).filter(User.password_reset_token_hash == token_h).first()
    if not user or not user.password_reset_expires_at:
        raise HTTPException(status_code=400, detail="Invalid or expired password reset token.")

    exp = user.password_reset_expires_at
    if exp.tzinfo is None:
        from datetime import timezone

        exp = exp.replace(tzinfo=timezone.utc)
    if exp < utcnow():
        raise HTTPException(status_code=400, detail="Password reset token has expired.")

    user.password_hash = hash_password(payload.new_password)
    user.password_reset_token_hash = None
    user.password_reset_expires_at = None

    # Revoke all active sessions on password reset
    db.query(UserSession).filter(UserSession.user_id == user.id).update({"is_revoked": True})
    db.commit()
    return {"message": "Password reset successfully. Please log in with your new password."}


@router.post("/verify-email")
def verify_email(payload: VerifyEmailRequest, db: Session = Depends(get_db)):
    token_h = hash_token(payload.token.strip())
    user = db.query(User).filter(User.email_verification_token_hash == token_h).first()
    if not user:
        raise HTTPException(status_code=400, detail="Invalid verification token.")
    user.is_email_verified = True
    user.email_verification_token_hash = None
    db.commit()
    return {"message": "Email verified successfully.", "is_email_verified": True}


@router.post("/resend-verification")
def resend_verification(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.is_email_verified:
        return {"message": "Email is already verified."}
    token = generate_opaque_token(24)
    current_user.email_verification_token_hash = hash_token(token)
    db.commit()
    res = {"message": "Verification token generated."}
    if settings.ENVIRONMENT != "production":
        res["dev_verification_token"] = token
    return res


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _serialize_user(db, current_user)


@router.get("/sessions")
def list_my_sessions(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    sessions = (
        db.query(UserSession)
        .filter(UserSession.user_id == current_user.id)
        .order_by(desc(UserSession.created_at))
        .limit(20)
        .all()
    )
    return {
        "sessions": [
            {
                "id": s.id,
                "ip_address": s.ip_address,
                "user_agent": s.user_agent,
                "is_revoked": s.is_revoked,
                "created_at": s.created_at.isoformat(),
                "last_active_at": s.last_active_at.isoformat(),
                "expires_at": s.expires_at.isoformat(),
            }
            for s in sessions
        ]
    }


@router.delete("/sessions/{session_id}")
def revoke_my_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = (
        db.query(UserSession)
        .filter(UserSession.id == session_id, UserSession.user_id == current_user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
    session.is_revoked = True
    db.commit()
    return {"message": "Session revoked."}


@router.post("/sessions/revoke-all")
def revoke_all_sessions(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(UserSession).filter(UserSession.user_id == current_user.id).update({"is_revoked": True})
    db.commit()
    return {"message": "All sessions have been revoked. Please sign in again."}
