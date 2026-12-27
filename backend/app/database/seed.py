from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password, utcnow
from app.database.models import (
    Achievement,
    AppSetting,
    Game,
    GameConfiguration,
    GameConfigurationVersion,
    Notification,
    Role,
    User,
    UserProfile,
    UserRole,
    Wallet,
    WalletLedger,
)

settings = get_settings()

SEED_ROLES = [
    ("super_admin", "Super Admin", "Full platform control including roles, settings, and audits", ["*"]),
    (
        "admin",
        "Admin",
        "Manage games, probabilities, virtual wallet credits, users, and analytics",
        ["games:manage", "probabilities:manage", "users:manage", "wallet:manage", "analytics:read", "audit:read"],
    ),
    (
        "moderator",
        "Moderator",
        "View users, activity, analytics, and assist with moderation",
        ["users:read", "analytics:read", "audit:read"],
    ),
    ("user", "User", "Standard social gaming player", ["games:play", "wallet:read", "profile:manage"]),
]

SEED_GAMES = [
    {
        "slug": "slots",
        "name": "Royal Gold Slots",
        "category": "Slots",
        "description": "Classic 3-reel luxury slot simulation featuring crowns, diamonds, sevens, and golden bars.",
        "rules_text": "Choose a virtual coin stake and spin. Three matching symbols award high multipliers; any pair of premium symbols awards a partial payout. All spins use server-side CSPRNG randomness.",
        "thumbnail_url": "/games/slots.svg",
        "is_featured": True,
        "min_coins": 10,
        "max_coins": 2000,
        "default_coins": 100,
        "sort_order": 1,
        "user_win_probability": 0.44,
        "system_win_probability": 0.56,
        "draw_probability": 0.0,
        "rtp_percentage": 96.0,
        "max_payout_multiplier": 25.0,
    },
    {
        "slug": "roulette",
        "name": "Obsidian Roulette",
        "category": "Table",
        "description": "European single-zero roulette simulation with red, black, even, odd, dozen, and straight bets.",
        "rules_text": "Place virtual coins on a European wheel (0-36). Single number pays 36x, dozens pay 3x, and even-money bets (red/black/even/odd) pay 2x. Determined strictly server-side.",
        "thumbnail_url": "/games/roulette.svg",
        "is_featured": True,
        "min_coins": 10,
        "max_coins": 5000,
        "default_coins": 100,
        "sort_order": 2,
        "user_win_probability": 0.4865,
        "system_win_probability": 0.5135,
        "draw_probability": 0.0,
        "rtp_percentage": 97.3,
        "max_payout_multiplier": 36.0,
    },
    {
        "slug": "blackjack",
        "name": "Velvet Blackjack",
        "category": "Cards",
        "description": "Classic 21 simulation against the dealer. Hit, stand, or double down with transparent deck draws.",
        "rules_text": "Aim for a hand closer to 21 than the dealer without busting. Natural blackjack pays 2.5x, standard win pays 2x, push refunds stake. Dealer stands on 17.",
        "thumbnail_url": "/games/blackjack.svg",
        "is_featured": True,
        "min_coins": 25,
        "max_coins": 5000,
        "default_coins": 100,
        "sort_order": 3,
        "user_win_probability": 0.425,
        "system_win_probability": 0.49,
        "draw_probability": 0.085,
        "rtp_percentage": 99.0,
        "max_payout_multiplier": 2.5,
    },
    {
        "slug": "poker",
        "name": "High-Roller Video Poker",
        "category": "Cards",
        "description": "Jacks-or-Better 5-card draw simulation with crisp hand evaluation and instant payouts.",
        "rules_text": "Receive 5 virtual cards and choose which to hold before the single draw. Jacks or Better and higher poker hands earn tiered virtual coin multipliers.",
        "thumbnail_url": "/games/poker.svg",
        "is_featured": False,
        "min_coins": 25,
        "max_coins": 3000,
        "default_coins": 100,
        "sort_order": 4,
        "user_win_probability": 0.45,
        "system_win_probability": 0.55,
        "draw_probability": 0.0,
        "rtp_percentage": 97.5,
        "max_payout_multiplier": 50.0,
    },
    {
        "slug": "dice",
        "name": "Golden Dice",
        "category": "Instant",
        "description": "Provably fair 0.00-99.99 roll simulation where you pick your target threshold and direction.",
        "rules_text": "Select Roll Under or Roll Over and a target between 5 and 95. Payout multiplier adjusts transparently from your chosen win chance with a fixed disclosed house edge.",
        "thumbnail_url": "/games/dice.svg",
        "is_featured": True,
        "min_coins": 10,
        "max_coins": 5000,
        "default_coins": 100,
        "sort_order": 5,
        "user_win_probability": 0.50,
        "system_win_probability": 0.50,
        "draw_probability": 0.0,
        "rtp_percentage": 98.0,
        "max_payout_multiplier": 19.6,
    },
    {
        "slug": "crash",
        "name": "Goldline Crash",
        "category": "Multiplier",
        "description": "Simulated rising multiplier curve. Set your auto-cashout target before the server-determined crash point.",
        "rules_text": "Choose your virtual coin stake and target cashout multiplier (1.10x to 50.00x). If the server-generated crash point meets or exceeds your target, you win stake × target.",
        "thumbnail_url": "/games/crash.svg",
        "is_featured": True,
        "min_coins": 10,
        "max_coins": 5000,
        "default_coins": 100,
        "sort_order": 6,
        "user_win_probability": 0.48,
        "system_win_probability": 0.52,
        "draw_probability": 0.0,
        "rtp_percentage": 96.0,
        "max_payout_multiplier": 50.0,
    },
]

SEED_ACHIEVEMENTS = [
    ("first_spin", "First Hand", "Complete your very first social casino game session.", "sparkles", 200, "sessions", 1),
    ("high_roller", "Royal Regular", "Complete 10 game sessions across the platform.", "crown", 500, "sessions", 10),
    ("lucky_streak", "Golden Touch", "Record 5 winning game sessions.", "trophy", 400, "wins", 5),
    ("daily_devotee", "Daily Collector", "Claim a daily free virtual coin reward.", "gift", 150, "daily_claim", 1),
]

SEED_SETTINGS = [
    ("platform_name", {"value": "RoyalVault Social Casino"}, "Public platform title", True),
    ("maintenance_mode", {"enabled": False}, "Temporarily disable gameplay for maintenance", True),
    ("welcome_bonus_coins", {"amount": settings.WELCOME_BONUS_COINS}, "Virtual coins granted upon registration", False),
    ("daily_reward_base_coins", {"amount": settings.DAILY_REWARD_BASE_COINS}, "Base daily login virtual coins", True),
    (
        "crypto_boundary",
        {
            "payments_enabled": False,
            "crypto_enabled": False,
            "message": "Crypto deposits, withdrawals, real-money wagering, and monetary redemption are permanently disabled on this social gaming platform.",
        },
        "Disabled future payment boundary configuration",
        True,
    ),
    (
        "google_oauth",
        {"enabled": settings.GOOGLE_OAUTH_ENABLED, "message": "Optional Google login is disabled until configured."},
        "Google OAuth availability",
        True,
    ),
]


def seed_database(db: Session) -> None:
    # 1. Roles
    role_map: dict[str, Role] = {}
    for name, display_name, description, permissions in SEED_ROLES:
        role = db.query(Role).filter(Role.name == name).first()
        if not role:
            role = Role(name=name, display_name=display_name, description=description, permissions=permissions)
            db.add(role)
            db.flush()
        role_map[name] = role

    # 2. Games & initial versioned probability configs
    for gdata in SEED_GAMES:
        game = db.query(Game).filter(Game.slug == gdata["slug"]).first()
        if not game:
            game = Game(
                slug=gdata["slug"],
                name=gdata["name"],
                category=gdata["category"],
                description=gdata["description"],
                rules_text=gdata["rules_text"],
                thumbnail_url=gdata["thumbnail_url"],
                is_active=True,
                is_featured=gdata["is_featured"],
                min_coins=gdata["min_coins"],
                max_coins=gdata["max_coins"],
                default_coins=gdata["default_coins"],
                sort_order=gdata["sort_order"],
            )
            db.add(game)
            db.flush()

            version = GameConfigurationVersion(
                game_id=game.id,
                version_number=1,
                game_mode="standard",
                user_win_probability=gdata["user_win_probability"],
                system_win_probability=gdata["system_win_probability"],
                draw_probability=gdata["draw_probability"],
                rtp_percentage=gdata["rtp_percentage"],
                status="active",
                effective_date=utcnow(),
                change_reason="Initial platform launch probability disclosure",
                parameters={"max_payout_multiplier": gdata["max_payout_multiplier"]},
            )
            db.add(version)
            db.flush()

            config = GameConfiguration(
                game_id=game.id,
                active_version_id=version.id,
                active_version_number=1,
                game_mode="standard",
                min_coins=gdata["min_coins"],
                max_coins=gdata["max_coins"],
                max_payout_multiplier=gdata["max_payout_multiplier"],
                rules_payload={"fairness": "CSPRNG server-side authoritative"},
            )
            db.add(config)

    # 3. Achievements
    for code, title, description, icon, reward_coins, ctype, cval in SEED_ACHIEVEMENTS:
        if not db.query(Achievement).filter(Achievement.code == code).first():
            db.add(
                Achievement(
                    code=code,
                    title=title,
                    description=description,
                    icon=icon,
                    reward_coins=reward_coins,
                    criteria_type=ctype,
                    criteria_value=cval,
                )
            )

    # 4. App settings
    for key, value, description, is_public in SEED_SETTINGS:
        if not db.query(AppSetting).filter(AppSetting.key == key).first():
            db.add(AppSetting(key=key, value=value, description=description, is_public=is_public))

    # 5. Default Super Admin
    admin = db.query(User).filter(User.email == settings.SEED_ADMIN_EMAIL.lower()).first()
    if not admin:
        admin = User(
            username=settings.SEED_ADMIN_USERNAME,
            email=settings.SEED_ADMIN_EMAIL.lower(),
            password_hash=hash_password(settings.SEED_ADMIN_PASSWORD),
            is_active=True,
            is_email_verified=True,
            terms_accepted_at=utcnow(),
        )
        db.add(admin)
        db.flush()

        db.add(UserRole(user_id=admin.id, role_id=role_map["super_admin"].id))
        db.add(UserRole(user_id=admin.id, role_id=role_map["admin"].id))
        db.add(UserProfile(user_id=admin.id, display_name="Platform Super Admin", favorite_game="slots"))

        wallet = Wallet(user_id=admin.id, balance=50000, total_credited=50000, total_debited=0)
        db.add(wallet)
        db.flush()

        db.add(
            WalletLedger(
                wallet_id=wallet.id,
                user_id=admin.id,
                entry_type="credit",
                category="welcome_bonus",
                amount=50000,
                balance_before=0,
                balance_after=50000,
                idempotency_key=f"seed-admin-welcome-{admin.id}",
                description="Initial virtual coin allocation for Super Admin account",
            )
        )
        db.add(
            Notification(
                user_id=admin.id,
                title="Welcome to RoyalVault Admin",
                message="Your platform has been seeded with 6 server-authoritative games and versioned probability disclosures.",
                notification_type="system",
            )
        )

    db.commit()
