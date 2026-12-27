from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.dependencies import get_current_user
from app.core.security import utcnow
from app.database.models import Achievement, DailyReward, Notification, User
from app.database.session import get_db
from app.modules.wallet.service import apply_wallet_transaction

router = APIRouter(prefix="/rewards", tags=["Daily Rewards"])
settings = get_settings()


@router.get("/daily/status")
def get_daily_reward_status(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    now = utcnow()
    today_str = now.strftime("%Y-%m-%d")
    yesterday_str = (now - timedelta(days=1)).strftime("%Y-%m-%d")

    claimed_today = (
        db.query(DailyReward)
        .filter(DailyReward.user_id == current_user.id, DailyReward.claim_date == today_str)
        .first()
    )
    last_claim = (
        db.query(DailyReward)
        .filter(DailyReward.user_id == current_user.id)
        .order_by(desc(DailyReward.claimed_at))
        .first()
    )

    if claimed_today:
        current_streak = claimed_today.streak_day
        next_streak = min(current_streak + 1, settings.DAILY_REWARD_MAX_STREAK)
    elif last_claim and last_claim.claim_date == yesterday_str:
        current_streak = last_claim.streak_day
        next_streak = min(current_streak + 1, settings.DAILY_REWARD_MAX_STREAK)
    else:
        current_streak = 0
        next_streak = 1

    next_reward_coins = settings.DAILY_REWARD_BASE_COINS + (next_streak - 1) * settings.DAILY_REWARD_STREAK_BONUS

    history = (
        db.query(DailyReward)
        .filter(DailyReward.user_id == current_user.id)
        .order_by(desc(DailyReward.claimed_at))
        .limit(14)
        .all()
    )
    achievements = db.query(Achievement).all()

    return {
        "can_claim_today": claimed_today is None,
        "today_date": today_str,
        "current_streak": current_streak,
        "next_streak_day": next_streak,
        "next_reward_coins": next_reward_coins,
        "base_coins": settings.DAILY_REWARD_BASE_COINS,
        "streak_bonus": settings.DAILY_REWARD_STREAK_BONUS,
        "max_streak_days": settings.DAILY_REWARD_MAX_STREAK,
        "history": [
            {
                "claim_date": h.claim_date,
                "streak_day": h.streak_day,
                "coins_awarded": h.coins_awarded,
                "claimed_at": h.claimed_at.isoformat(),
            }
            for h in history
        ],
        "achievements": [
            {
                "code": a.code,
                "title": a.title,
                "description": a.description,
                "icon": a.icon,
                "reward_coins": a.reward_coins,
                "criteria_type": a.criteria_type,
                "criteria_value": a.criteria_value,
            }
            for a in achievements
        ],
    }


@router.post("/daily/claim")
def claim_daily_reward(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    now = utcnow()
    today_str = now.strftime("%Y-%m-%d")
    yesterday_str = (now - timedelta(days=1)).strftime("%Y-%m-%d")

    existing = (
        db.query(DailyReward)
        .filter(DailyReward.user_id == current_user.id, DailyReward.claim_date == today_str)
        .first()
    )
    if existing:
        raise HTTPException(status_code=409, detail="Daily reward already claimed today.")

    last_claim = (
        db.query(DailyReward)
        .filter(DailyReward.user_id == current_user.id)
        .order_by(desc(DailyReward.claimed_at))
        .first()
    )
    if last_claim and last_claim.claim_date == yesterday_str:
        streak_day = min(last_claim.streak_day + 1, settings.DAILY_REWARD_MAX_STREAK)
    else:
        streak_day = 1

    coins_awarded = settings.DAILY_REWARD_BASE_COINS + (streak_day - 1) * settings.DAILY_REWARD_STREAK_BONUS
    wallet, ledger_entry, _ = apply_wallet_transaction(
        db,
        user_id=current_user.id,
        entry_type="credit",
        amount=coins_awarded,
        category="daily_reward",
        idempotency_key=f"daily-reward-{current_user.id}-{today_str}",
        description=f"Daily reward (Day {streak_day} streak)",
        reference_type="daily_reward",
        reference_id=today_str,
    )

    reward = DailyReward(
        user_id=current_user.id,
        claim_date=today_str,
        streak_day=streak_day,
        coins_awarded=coins_awarded,
        ledger_id=ledger_entry.id,
        claimed_at=now,
    )
    db.add(reward)
    db.add(
        Notification(
            user_id=current_user.id,
            title="Daily Reward Claimed!",
            message=f"You collected {coins_awarded:,} free virtual coins (Day {streak_day} streak).",
            notification_type="reward",
        )
    )
    db.commit()

    return {
        "message": f"Claimed {coins_awarded:,} free virtual coins!",
        "coins_awarded": coins_awarded,
        "streak_day": streak_day,
        "new_balance": wallet.balance,
        "claim_date": today_str,
    }
