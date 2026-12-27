from datetime import datetime, timezone
import uuid
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.database.session import Base


def _uuid() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


# 1. users
class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=_uuid)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False, index=True)
    is_email_verified = Column(Boolean, default=False, nullable=False)
    email_verification_token_hash = Column(String(128), nullable=True)
    password_reset_token_hash = Column(String(128), nullable=True)
    password_reset_expires_at = Column(DateTime(timezone=True), nullable=True)
    terms_accepted_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)
    last_login_at = Column(DateTime(timezone=True), nullable=True)
    suspicious_flag = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)

    roles = relationship("UserRole", back_populates="user", cascade="all, delete-orphan")
    profile = relationship("UserProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    wallet = relationship("Wallet", back_populates="user", uselist=False, cascade="all, delete-orphan")
    sessions = relationship("UserSession", back_populates="user", cascade="all, delete-orphan")


# 2. roles
class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(40), unique=True, nullable=False, index=True)  # super_admin, admin, moderator, user
    display_name = Column(String(60), nullable=False)
    description = Column(String(255), nullable=True)
    permissions = Column(JSON, default=list, nullable=False)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)


# 3. user_roles
class UserRole(Base):
    __tablename__ = "user_roles"
    __table_args__ = (UniqueConstraint("user_id", "role_id", name="uq_user_role"),)

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    role_id = Column(Integer, ForeignKey("roles.id", ondelete="CASCADE"), nullable=False, index=True)
    assigned_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)

    user = relationship("User", back_populates="roles")
    role = relationship("Role")


# 4. user_profiles
class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    display_name = Column(String(80), nullable=True)
    avatar_url = Column(String(255), nullable=True)
    bio = Column(Text, nullable=True)
    country = Column(String(60), nullable=True)
    favorite_game = Column(String(60), nullable=True)
    total_games_played = Column(Integer, default=0, nullable=False)
    total_wins = Column(Integer, default=0, nullable=False)
    current_streak = Column(Integer, default=0, nullable=False)
    best_streak = Column(Integer, default=0, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)

    user = relationship("User", back_populates="profile")


# 5. user_sessions
class UserSession(Base):
    __tablename__ = "user_sessions"

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    refresh_token_hash = Column(String(128), unique=True, nullable=False, index=True)
    ip_address = Column(String(64), nullable=True)
    user_agent = Column(String(255), nullable=True)
    is_revoked = Column(Boolean, default=False, nullable=False, index=True)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)
    last_active_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)

    user = relationship("User", back_populates="sessions")


# 6. games
class Game(Base):
    __tablename__ = "games"

    id = Column(String(36), primary_key=True, default=_uuid)
    slug = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String(100), nullable=False)
    category = Column(String(50), nullable=False, index=True)  # Slots, Table, Cards, Instant, Multiplier
    description = Column(Text, nullable=False)
    rules_text = Column(Text, nullable=False)
    thumbnail_url = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False, index=True)
    is_featured = Column(Boolean, default=False, nullable=False)
    min_coins = Column(Integer, default=10, nullable=False)
    max_coins = Column(Integer, default=5000, nullable=False)
    default_coins = Column(Integer, default=100, nullable=False)
    sort_order = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)

    config = relationship("GameConfiguration", back_populates="game", uselist=False, cascade="all, delete-orphan")
    versions = relationship("GameConfigurationVersion", back_populates="game", cascade="all, delete-orphan")


# 7. game_configurations
class GameConfiguration(Base):
    __tablename__ = "game_configurations"

    id = Column(Integer, primary_key=True, autoincrement=True)
    game_id = Column(String(36), ForeignKey("games.id", ondelete="CASCADE"), unique=True, nullable=False)
    active_version_id = Column(String(36), nullable=True)
    active_version_number = Column(Integer, default=1, nullable=False)
    game_mode = Column(String(60), default="standard", nullable=False)
    min_coins = Column(Integer, default=10, nullable=False)
    max_coins = Column(Integer, default=5000, nullable=False)
    max_payout_multiplier = Column(Float, default=10.0, nullable=False)
    rules_payload = Column(JSON, default=dict, nullable=False)
    updated_by_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)

    game = relationship("Game", back_populates="config")


# 8. game_configuration_versions
class GameConfigurationVersion(Base):
    __tablename__ = "game_configuration_versions"
    __table_args__ = (
        UniqueConstraint("game_id", "version_number", name="uq_game_config_version"),
        CheckConstraint("user_win_probability >= 0 AND user_win_probability <= 1", name="ck_user_win_prob"),
        CheckConstraint("system_win_probability >= 0 AND system_win_probability <= 1", name="ck_sys_win_prob"),
    )

    id = Column(String(36), primary_key=True, default=_uuid)
    game_id = Column(String(36), ForeignKey("games.id", ondelete="CASCADE"), nullable=False, index=True)
    version_number = Column(Integer, nullable=False)
    game_mode = Column(String(60), default="standard", nullable=False)
    user_win_probability = Column(Float, nullable=False)
    system_win_probability = Column(Float, nullable=False)
    draw_probability = Column(Float, default=0.0, nullable=False)
    rtp_percentage = Column(Float, nullable=False)
    status = Column(String(30), default="active", nullable=False, index=True)  # active, archived, draft
    effective_date = Column(DateTime(timezone=True), default=_utcnow, nullable=False)
    change_reason = Column(String(255), nullable=True)
    parameters = Column(JSON, default=dict, nullable=False)
    created_by_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)

    game = relationship("Game", back_populates="versions")


# 9. game_sessions
class GameSession(Base):
    __tablename__ = "game_sessions"
    __table_args__ = (Index("ix_game_sessions_user_created", "user_id", "created_at"),)

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    game_id = Column(String(36), ForeignKey("games.id", ondelete="CASCADE"), nullable=False, index=True)
    config_version_id = Column(
        String(36), ForeignKey("game_configuration_versions.id", ondelete="SET NULL"), nullable=True
    )
    config_version_number = Column(Integer, default=1, nullable=False)
    stake_coins = Column(Integer, nullable=False)
    payout_coins = Column(Integer, default=0, nullable=False)
    net_coins = Column(Integer, default=0, nullable=False)
    status = Column(String(30), default="completed", nullable=False, index=True)  # completed, active, cancelled
    idempotency_key = Column(String(120), unique=True, nullable=True, index=True)
    client_input = Column(JSON, default=dict, nullable=False)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False, index=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    result = relationship("GameResult", back_populates="session", uselist=False, cascade="all, delete-orphan")


# 10. game_results
class GameResult(Base):
    __tablename__ = "game_results"

    id = Column(String(36), primary_key=True, default=_uuid)
    session_id = Column(String(36), ForeignKey("game_sessions.id", ondelete="CASCADE"), unique=True, nullable=False)
    outcome = Column(String(30), nullable=False, index=True)  # win, loss, push
    multiplier = Column(Float, default=0.0, nullable=False)
    result_payload = Column(JSON, default=dict, nullable=False)
    fairness_hash = Column(String(128), nullable=False)
    verification_nonce = Column(String(64), nullable=False)
    disclosed_user_win_prob = Column(Float, nullable=False)
    disclosed_system_win_prob = Column(Float, nullable=False)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)

    session = relationship("GameSession", back_populates="result")


# 11. wallets
class Wallet(Base):
    __tablename__ = "wallets"
    __table_args__ = (CheckConstraint("balance >= 0", name="ck_wallet_non_negative"),)

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    balance = Column(Integer, default=0, nullable=False)
    total_credited = Column(Integer, default=0, nullable=False)
    total_debited = Column(Integer, default=0, nullable=False)
    currency_code = Column(String(16), default="VCOIN", nullable=False)
    updated_at = Column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)

    user = relationship("User", back_populates="wallet")
    ledger_entries = relationship("WalletLedger", back_populates="wallet", cascade="all, delete-orphan")


# 12. wallet_ledger (Immutable ledger entries)
class WalletLedger(Base):
    __tablename__ = "wallet_ledger"
    __table_args__ = (
        Index("ix_wallet_ledger_wallet_created", "wallet_id", "created_at"),
        CheckConstraint("amount > 0", name="ck_ledger_positive_amount"),
    )

    id = Column(String(36), primary_key=True, default=_uuid)
    wallet_id = Column(String(36), ForeignKey("wallets.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    entry_type = Column(String(16), nullable=False, index=True)  # credit, debit
    category = Column(String(50), nullable=False, index=True)
    # welcome_bonus, daily_reward, promo_reward, game_stake, game_payout, admin_credit, admin_debit
    amount = Column(Integer, nullable=False)
    balance_before = Column(Integer, nullable=False)
    balance_after = Column(Integer, nullable=False)
    idempotency_key = Column(String(120), unique=True, nullable=False, index=True)
    reference_type = Column(String(50), nullable=True)
    reference_id = Column(String(64), nullable=True)
    description = Column(String(255), nullable=False)
    meta = Column(JSON, default=dict, nullable=False)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)

    wallet = relationship("Wallet", back_populates="ledger_entries")


# 13. daily_rewards
class DailyReward(Base):
    __tablename__ = "daily_rewards"
    __table_args__ = (UniqueConstraint("user_id", "claim_date", name="uq_user_daily_reward_date"),)

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    claim_date = Column(String(10), nullable=False, index=True)  # YYYY-MM-DD (UTC)
    streak_day = Column(Integer, default=1, nullable=False)
    coins_awarded = Column(Integer, nullable=False)
    ledger_id = Column(String(36), ForeignKey("wallet_ledger.id", ondelete="SET NULL"), nullable=True)
    claimed_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)


# 14. achievements
class Achievement(Base):
    __tablename__ = "achievements"

    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(String(60), unique=True, nullable=False, index=True)
    title = Column(String(100), nullable=False)
    description = Column(String(255), nullable=False)
    icon = Column(String(40), default="trophy", nullable=False)
    reward_coins = Column(Integer, default=250, nullable=False)
    criteria_type = Column(String(50), nullable=False)
    criteria_value = Column(Integer, default=1, nullable=False)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)


# 15. leaderboard
class LeaderboardEntry(Base):
    __tablename__ = "leaderboard"
    __table_args__ = (UniqueConstraint("user_id", "period", name="uq_leaderboard_user_period"),)

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    period = Column(String(20), default="all_time", nullable=False, index=True)  # all_time, weekly, monthly
    total_sessions = Column(Integer, default=0, nullable=False)
    total_wins = Column(Integer, default=0, nullable=False)
    total_wagered_coins = Column(Integer, default=0, nullable=False)
    total_won_coins = Column(Integer, default=0, nullable=False)
    net_profit_coins = Column(Integer, default=0, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)


# 16. notifications
class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(120), nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(String(30), default="info", nullable=False)  # info, reward, security, game, system
    is_read = Column(Boolean, default=False, nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)


# 17. admin_audit_logs
class AdminAuditLog(Base):
    __tablename__ = "admin_audit_logs"

    id = Column(String(36), primary_key=True, default=_uuid)
    admin_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    action = Column(String(80), nullable=False, index=True)
    target_type = Column(String(60), nullable=False, index=True)
    target_id = Column(String(64), nullable=True)
    details = Column(JSON, default=dict, nullable=False)
    ip_address = Column(String(64), nullable=True)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False, index=True)


# 18. game_statistics
class GameStatistic(Base):
    __tablename__ = "game_statistics"
    __table_args__ = (UniqueConstraint("game_id", "stat_date", name="uq_game_stat_date"),)

    id = Column(Integer, primary_key=True, autoincrement=True)
    game_id = Column(String(36), ForeignKey("games.id", ondelete="CASCADE"), nullable=False, index=True)
    stat_date = Column(String(10), nullable=False, index=True)  # YYYY-MM-DD
    total_sessions = Column(Integer, default=0, nullable=False)
    win_count = Column(Integer, default=0, nullable=False)
    loss_count = Column(Integer, default=0, nullable=False)
    push_count = Column(Integer, default=0, nullable=False)
    total_staked_coins = Column(Integer, default=0, nullable=False)
    total_payout_coins = Column(Integer, default=0, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)


# 19. rng_audit_logs
class RNGAuditLog(Base):
    __tablename__ = "rng_audit_logs"

    id = Column(String(36), primary_key=True, default=_uuid)
    session_id = Column(String(36), ForeignKey("game_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    game_slug = Column(String(50), nullable=False, index=True)
    rng_method = Column(String(60), default="python_secrets_csprng", nullable=False)
    commitment_hash = Column(String(128), nullable=False)
    nonce = Column(String(64), nullable=False)
    disclosed_config_version = Column(Integer, nullable=False)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)


# 20. app_settings
class AppSetting(Base):
    __tablename__ = "app_settings"

    id = Column(Integer, primary_key=True, autoincrement=True)
    key = Column(String(80), unique=True, nullable=False, index=True)
    value = Column(JSON, nullable=False)
    description = Column(String(255), nullable=True)
    is_public = Column(Boolean, default=False, nullable=False)
    updated_by_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)
