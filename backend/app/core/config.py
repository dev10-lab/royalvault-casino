from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    APP_NAME: str = "RoyalVault Social Casino"
    ENVIRONMENT: str = "development"
    DATABASE_URL: str = "sqlite:///./casino_dev.db"

    # Security
    JWT_SECRET_KEY: str = "dev-only-change-me-royalvault-secret-key-2026-not-for-prod"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # CORS
    FRONTEND_URL: str = "http://localhost:5173"

    # Free-tier optimized PostgreSQL pooling
    DB_POOL_SIZE: int = 3
    DB_MAX_OVERFLOW: int = 2
    DB_POOL_RECYCLE: int = 300

    # Virtual coin defaults
    WELCOME_BONUS_COINS: int = 10000
    DAILY_REWARD_BASE_COINS: int = 500
    DAILY_REWARD_STREAK_BONUS: int = 100
    DAILY_REWARD_MAX_STREAK: int = 7

    # Optional Google OAuth (disabled until configured)
    GOOGLE_OAUTH_ENABLED: bool = False
    GOOGLE_CLIENT_ID: str = ""

    # Crypto / payment boundary (always disabled for social casino)
    PAYMENTS_ENABLED: bool = False
    CRYPTO_ENABLED: bool = False

    # Seed admin (only used if no admin exists)
    SEED_ADMIN_EMAIL: str = "admin@royalvault.local"
    SEED_ADMIN_USERNAME: str = "superadmin"
    SEED_ADMIN_PASSWORD: str = "ChangeMeAdmin!2026"

    # Rate limit defaults (requests per minute)
    RATE_LIMIT_PER_MINUTE: int = 120
    AUTH_RATE_LIMIT_PER_MINUTE: int = 25

    @property
    def cors_origins(self) -> List[str]:
        origins = [o.strip().rstrip("/") for o in self.FRONTEND_URL.split(",") if o.strip()]
        if self.ENVIRONMENT != "production":
            for local in ("http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"):
                if local not in origins:
                    origins.append(local)
        return origins

    @property
    def normalized_database_url(self) -> str:
        url = self.DATABASE_URL
        if url.startswith("postgres://"):
            return url.replace("postgres://", "postgresql+psycopg2://", 1)
        if url.startswith("postgresql://") and "+psycopg" not in url:
            return url.replace("postgresql://", "postgresql+psycopg2://", 1)
        return url


@lru_cache
def get_settings() -> Settings:
    return Settings()
