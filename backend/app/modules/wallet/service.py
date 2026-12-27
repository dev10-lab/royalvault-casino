from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database.models import Wallet, WalletLedger


def get_or_create_wallet(db: Session, user_id: str) -> Wallet:
    wallet = db.query(Wallet).filter(Wallet.user_id == user_id).first()
    if not wallet:
        wallet = Wallet(user_id=user_id, balance=0, total_credited=0, total_debited=0, currency_code="VCOIN")
        db.add(wallet)
        db.flush()
    return wallet


def apply_wallet_transaction(
    db: Session,
    *,
    user_id: str,
    entry_type: str,
    amount: int,
    category: str,
    idempotency_key: str,
    description: str,
    reference_type: Optional[str] = None,
    reference_id: Optional[str] = None,
    meta: Optional[dict] = None,
    commit: bool = False,
) -> tuple[Wallet, WalletLedger, bool]:
    """
    Atomically applies a credit or debit to a user's virtual wallet with an immutable ledger entry.
    Returns (wallet, ledger_entry, created_flag). If idempotency_key already exists, returns existing entry.
    """
    if amount <= 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Transaction amount must be positive")
    if entry_type not in ("credit", "debit"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid ledger entry type")

    # Idempotency check
    existing = db.query(WalletLedger).filter(WalletLedger.idempotency_key == idempotency_key).first()
    if existing:
        wallet = db.query(Wallet).filter(Wallet.id == existing.wallet_id).first()
        return wallet, existing, False

    # Lock wallet row on PostgreSQL (SELECT ... FOR UPDATE)
    query = db.query(Wallet).filter(Wallet.user_id == user_id)
    if db.bind and db.bind.dialect.name != "sqlite":
        query = query.with_for_update()
    wallet = query.first()
    if not wallet:
        wallet = get_or_create_wallet(db, user_id)

    balance_before = int(wallet.balance)
    if entry_type == "debit":
        if balance_before < amount:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient virtual coins. Available: {balance_before}, Required: {amount}",
            )
        balance_after = balance_before - amount
        wallet.total_debited = int(wallet.total_debited) + amount
    else:
        balance_after = balance_before + amount
        wallet.total_credited = int(wallet.total_credited) + amount

    wallet.balance = balance_after

    entry = WalletLedger(
        wallet_id=wallet.id,
        user_id=user_id,
        entry_type=entry_type,
        category=category,
        amount=amount,
        balance_before=balance_before,
        balance_after=balance_after,
        idempotency_key=idempotency_key,
        reference_type=reference_type,
        reference_id=reference_id,
        description=description,
        meta=meta or {},
    )
    db.add(entry)
    db.flush()

    if commit:
        db.commit()
        db.refresh(wallet)
        db.refresh(entry)

    return wallet, entry, True


def reconcile_wallet(db: Session, user_id: str) -> dict:
    wallet = get_or_create_wallet(db, user_id)
    credits = (
        db.query(func.coalesce(func.sum(WalletLedger.amount), 0))
        .filter(WalletLedger.wallet_id == wallet.id, WalletLedger.entry_type == "credit")
        .scalar()
        or 0
    )
    debits = (
        db.query(func.coalesce(func.sum(WalletLedger.amount), 0))
        .filter(WalletLedger.wallet_id == wallet.id, WalletLedger.entry_type == "debit")
        .scalar()
        or 0
    )
    ledger_balance = int(credits) - int(debits)
    is_balanced = ledger_balance == int(wallet.balance)
    return {
        "wallet_id": wallet.id,
        "wallet_balance": int(wallet.balance),
        "ledger_credits": int(credits),
        "ledger_debits": int(debits),
        "ledger_computed_balance": ledger_balance,
        "is_balanced": is_balanced,
        "discrepancy": int(wallet.balance) - ledger_balance,
    }
