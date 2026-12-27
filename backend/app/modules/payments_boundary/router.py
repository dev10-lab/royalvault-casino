from fastapi import APIRouter, HTTPException, status

from app.core.config import get_settings

router = APIRouter(prefix="/payments", tags=["Crypto & Payments Boundary (Disabled)"])
settings = get_settings()

DISABLED_MESSAGE = (
    "Crypto deposits, withdrawals, real-money wagering, and monetary redemption are unavailable. "
    "RoyalVault operates strictly as a free virtual-coin social gaming platform."
)


@router.get("/status")
def get_payment_boundary_status():
    return {
        "payments_enabled": False,
        "crypto_enabled": False,
        "real_money_wagering": False,
        "withdrawals_enabled": False,
        "coin_redemption_enabled": False,
        "environment_flag_payments": settings.PAYMENTS_ENABLED,
        "environment_flag_crypto": settings.CRYPTO_ENABLED,
        "status": "disabled_by_policy",
        "message": DISABLED_MESSAGE,
    }


@router.post("/crypto/deposit")
def disabled_crypto_deposit():
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=DISABLED_MESSAGE)


@router.post("/crypto/withdraw")
def disabled_crypto_withdraw():
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=DISABLED_MESSAGE)


@router.post("/redeem")
def disabled_redemption():
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=DISABLED_MESSAGE)
