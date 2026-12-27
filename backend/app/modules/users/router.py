from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, get_user_roles
from app.core.security import hash_password, verify_password
from app.database.models import User, UserProfile, UserSession
from app.database.session import get_db
from app.modules.wallet.service import get_or_create_wallet

router = APIRouter(prefix="/users", tags=["Users"])


class UpdateProfileRequest(BaseModel):
    display_name: str | None = Field(None, max_length=80)
    bio: str | None = Field(None, max_length=500)
    country: str | None = Field(None, max_length=60)
    favorite_game: str | None = Field(None, max_length=60)
    avatar_url: str | None = Field(None, max_length=255)


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str = Field(..., min_length=8, max_length=128)


@router.get("/profile")
def get_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter(UserProfile.user_id == current_user.id).first()
    if not profile:
        profile = UserProfile(user_id=current_user.id, display_name=current_user.username)
        db.add(profile)
        db.commit()
        db.refresh(profile)

    wallet = get_or_create_wallet(db, current_user.id)
    roles = get_user_roles(db, current_user.id)
    win_rate = (
        round((profile.total_wins / profile.total_games_played) * 100, 2)
        if profile.total_games_played > 0
        else 0.0
    )

    return {
        "id": current_user.id,
        "username": current_user.username,
        "email": current_user.email,
        "is_email_verified": current_user.is_email_verified,
        "roles": roles,
        "balance": wallet.balance,
        "display_name": profile.display_name or current_user.username,
        "avatar_url": profile.avatar_url,
        "bio": profile.bio or "",
        "country": profile.country or "",
        "favorite_game": profile.favorite_game or "",
        "total_games_played": profile.total_games_played,
        "total_wins": profile.total_wins,
        "win_rate": win_rate,
        "current_streak": profile.current_streak,
        "best_streak": profile.best_streak,
        "created_at": current_user.created_at.isoformat(),
        "last_login_at": current_user.last_login_at.isoformat() if current_user.last_login_at else None,
    }


@router.put("/profile")
def update_profile(
    payload: UpdateProfileRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(UserProfile).filter(UserProfile.user_id == current_user.id).first()
    if not profile:
        profile = UserProfile(user_id=current_user.id)
        db.add(profile)

    if payload.display_name is not None:
        profile.display_name = payload.display_name.strip()
    if payload.bio is not None:
        profile.bio = payload.bio.strip()
    if payload.country is not None:
        profile.country = payload.country.strip()
    if payload.favorite_game is not None:
        profile.favorite_game = payload.favorite_game.strip()
    if payload.avatar_url is not None:
        profile.avatar_url = payload.avatar_url.strip()

    db.commit()
    return {"message": "Profile updated successfully."}


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    if payload.new_password != payload.confirm_password:
        raise HTTPException(status_code=400, detail="New passwords do not match.")
    if payload.new_password == payload.current_password:
        raise HTTPException(status_code=400, detail="New password must differ from current password.")

    current_user.password_hash = hash_password(payload.new_password)
    db.query(UserSession).filter(UserSession.user_id == current_user.id).update({"is_revoked": True})
    db.commit()
    return {"message": "Password changed successfully. Other sessions have been revoked."}
