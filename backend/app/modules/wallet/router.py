from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.models import Game, GameSession, User, WalletLedger
from app.database.session import get_db
from app.modules.wallet.service import get_or_create_wallet, reconcile_wallet

router = APIRouter(prefix="/wallet", tags=["Virtual Wallet"])


@router.get("")
def get_wallet_summary(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    wallet = get_or_create_wallet(db, current_user.id)
    db.commit()

    # Game-wise virtual coin usage
    usage_rows = (
        db.query(
            Game.slug,
            Game.name,
            func.count(GameSession.id).label("sessions"),
            func.coalesce(func.sum(GameSession.stake_coins), 0).label("coins_used"),
            func.coalesce(func.sum(GameSession.payout_coins), 0).label("coins_won"),
        )
        .join(GameSession, GameSession.game_id == Game.id)
        .filter(GameSession.user_id == current_user.id)
        .group_by(Game.slug, Game.name)
        .all()
    )

    return {
        "wallet_id": wallet.id,
        "balance": wallet.balance,
        "total_credited": wallet.total_credited,
        "total_debited": wallet.total_debited,
        "currency_code": wallet.currency_code,
        "monetary_value": "NONE - Virtual social gaming coins only",
        "redeemable": False,
        "game_usage": [
            {
                "slug": r.slug,
                "name": r.name,
                "sessions": int(r.sessions),
                "coins_used": int(r.coins_used),
                "coins_won": int(r.coins_won),
                "net_coins": int(r.coins_won) - int(r.coins_used),
            }
            for r in usage_rows
        ],
    }


@router.get("/ledger")
def get_wallet_ledger(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    category: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(WalletLedger).filter(WalletLedger.user_id == current_user.id)
    if category:
        q = q.filter(WalletLedger.category == category)

    total = q.count()
    items = (
        q.order_by(desc(WalletLedger.created_at))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    return {
        "items": [
            {
                "id": e.id,
                "entry_type": e.entry_type,
                "category": e.category,
                "amount": e.amount,
                "balance_before": e.balance_before,
                "balance_after": e.balance_after,
                "description": e.description,
                "reference_type": e.reference_type,
                "reference_id": e.reference_id,
                "idempotency_key": e.idempotency_key,
                "created_at": e.created_at.isoformat(),
            }
            for e in items
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


@router.get("/reconcile")
def get_wallet_reconciliation(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return reconcile_wallet(db, current_user.id)
