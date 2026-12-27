from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.database.models import LeaderboardEntry, User, UserProfile
from app.database.session import get_db

router = APIRouter(prefix="/leaderboard", tags=["Leaderboard"])


@router.get("")
def get_leaderboard(
    period: str = Query("all_time", pattern="^(all_time|weekly|monthly)$"),
    limit: int = Query(25, ge=1, le=100),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(LeaderboardEntry, User.username, UserProfile.display_name, UserProfile.avatar_url)
        .join(User, User.id == LeaderboardEntry.user_id)
        .outerjoin(UserProfile, UserProfile.user_id == User.id)
        .filter(LeaderboardEntry.period == period)
        .order_by(desc(LeaderboardEntry.net_profit_coins), desc(LeaderboardEntry.total_wins))
        .limit(limit)
        .all()
    )

    return {
        "period": period,
        "note": "Rankings reflect virtual social gaming coins only (no real-money value).",
        "entries": [
            {
                "rank": idx + 1,
                "user_id": entry.user_id,
                "username": username,
                "display_name": display_name or username,
                "avatar_url": avatar_url,
                "total_sessions": entry.total_sessions,
                "total_wins": entry.total_wins,
                "total_wagered_coins": entry.total_wagered_coins,
                "total_won_coins": entry.total_won_coins,
                "net_profit_coins": entry.net_profit_coins,
                "win_rate": round((entry.total_wins / entry.total_sessions) * 100, 1)
                if entry.total_sessions > 0
                else 0.0,
            }
            for idx, (entry, username, display_name, avatar_url) in enumerate(rows)
        ],
    }
