from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.core.config import get_settings
from app.database import models  # noqa: F401
from app.database.seed import seed_database
from app.database.session import Base, SessionLocal, engine
from app.middleware.rate_limit import InMemoryRateLimitMiddleware
from app.modules.admin.router import router as admin_router
from app.modules.analytics.router import router as analytics_router
from app.modules.authentication.router import router as auth_router
from app.modules.games.router import router as games_router
from app.modules.leaderboard.router import router as leaderboard_router
from app.modules.notifications.router import router as notifications_router
from app.modules.payments_boundary.router import router as payments_router
from app.modules.rewards.router import router as rewards_router
from app.modules.users.router import router as users_router
from app.modules.wallet.router import router as wallet_router

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Ensure schema exists & seed roles/games/super-admin idempotently
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="Virtual-coin social casino gaming platform (no real-money wagering, crypto disabled).",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(InMemoryRateLimitMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Idempotency-Key"],
)

# Register modular routers
API_PREFIX = "/api"
app.include_router(auth_router, prefix=API_PREFIX)
app.include_router(users_router, prefix=API_PREFIX)
app.include_router(wallet_router, prefix=API_PREFIX)
app.include_router(games_router, prefix=API_PREFIX)
app.include_router(rewards_router, prefix=API_PREFIX)
app.include_router(leaderboard_router, prefix=API_PREFIX)
app.include_router(notifications_router, prefix=API_PREFIX)
app.include_router(payments_router, prefix=API_PREFIX)
app.include_router(analytics_router, prefix=API_PREFIX)
app.include_router(admin_router, prefix=API_PREFIX)


@app.get("/")
def root():
    return {
        "name": settings.APP_NAME,
        "status": "online",
        "mode": "social_gaming_virtual_coins_only",
        "crypto_enabled": False,
        "docs": "/api/docs",
    }


@app.get("/api/health")
def health_check():
    db_ok = False
    try:
        db = SessionLocal()
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False
    finally:
        db.close()

    return {
        "status": "healthy" if db_ok else "degraded",
        "database": "connected" if db_ok else "disconnected",
        "environment": settings.ENVIRONMENT,
        "crypto_enabled": False,
        "payments_enabled": False,
    }
