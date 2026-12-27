import os
import sys

import pytest
from fastapi.testclient import TestClient

os.environ["DATABASE_URL"] = "sqlite:///./test_royalvault.db"
os.environ["ENVIRONMENT"] = "test"
os.environ["JWT_SECRET_KEY"] = "test-secret-key-royalvault-automated-suite-2026"

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app.main import app  # noqa: E402
from app.database.session import Base, engine, SessionLocal  # noqa: E402
from app.database.seed import seed_database  # noqa: E402


@pytest.fixture(scope="module")
def client():
    if os.path.exists("test_royalvault.db"):
        try:
            os.remove("test_royalvault.db")
        except OSError:
            pass
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_database(db)
    db.close()

    with TestClient(app) as c:
        yield c

    if os.path.exists("test_royalvault.db"):
        try:
            os.remove("test_royalvault.db")
        except OSError:
            pass


def _register_user(client, username="player1", email="player1@example.com", password="Password123!"):
    res = client.post(
        "/api/auth/register",
        json={
            "username": username,
            "email": email,
            "password": password,
            "confirm_password": password,
            "terms_accepted": True,
        },
    )
    assert res.status_code == 201, res.text
    return res.json()


def _login_admin(client):
    res = client.post(
        "/api/auth/login",
        json={"identifier": "admin@royalvault.local", "password": "ChangeMeAdmin!2026"},
    )
    assert res.status_code == 200, res.text
    return res.json()


def test_health_and_payments_boundary(client):
    h = client.get("/api/health")
    assert h.status_code == 200
    assert h.json()["database"] == "connected"
    assert h.json()["crypto_enabled"] is False

    p = client.get("/api/payments/status")
    assert p.status_code == 200
    assert p.json()["payments_enabled"] is False
    assert p.json()["crypto_enabled"] is False

    dep = client.post("/api/payments/crypto/deposit")
    assert dep.status_code == 403


def test_register_login_and_welcome_wallet(client):
    data = _register_user(client, "alice_gold", "alice@example.com", "StrongPass!23")
    token = data["access_token"]
    assert data["user"]["balance"] == 10000
    assert "user" in data["user"]["roles"]

    # Duplicate email rejected
    dup = client.post(
        "/api/auth/register",
        json={
            "username": "alice_gold2",
            "email": "alice@example.com",
            "password": "StrongPass!23",
            "confirm_password": "StrongPass!23",
            "terms_accepted": True,
        },
    )
    assert dup.status_code == 409

    # Login
    login_res = client.post("/api/auth/login", json={"identifier": "alice_gold", "password": "StrongPass!23"})
    assert login_res.status_code == 200
    headers = {"Authorization": f"Bearer {token}"}

    # Reconcile wallet matches ledger
    rec = client.get("/api/wallet/reconcile", headers=headers)
    assert rec.status_code == 200
    assert rec.json()["is_balanced"] is True
    assert rec.json()["wallet_balance"] == 10000


def test_game_play_all_six_and_idempotency(client):
    user_data = _register_user(client, "gamer_bob", "bob@example.com", "StrongPass!23")
    headers = {"Authorization": f"Bearer {user_data['access_token']}"}

    games_res = client.get("/api/games")
    assert games_res.status_code == 200
    slugs = [g["slug"] for g in games_res.json()["games"]]
    assert set(["slots", "roulette", "blackjack", "poker", "dice", "crash"]).issubset(set(slugs))

    play_specs = [
        ("slots", 100, {}),
        ("roulette", 100, {"bet_type": "red"}),
        ("blackjack", 100, {"stand_at": 17}),
        ("poker", 100, {}),
        ("dice", 100, {"direction": "under", "target": 50}),
        ("crash", 100, {"target_multiplier": 2.0}),
    ]
    for slug, stake, cinput in play_specs:
        r = client.post(
            f"/api/games/{slug}/play",
            headers=headers,
            json={"stake_coins": stake, "client_input": cinput},
        )
        assert r.status_code == 200, f"{slug}: {r.text}"
        body = r.json()
        assert body["outcome"] in ("win", "loss", "push")
        assert body["fairness_hash"]
        assert body["config_version_number"] >= 1

    # Idempotency check on duplicate play request
    idem_key = "test-idem-slots-unique-001"
    r1 = client.post(
        "/api/games/slots/play",
        headers=headers,
        json={"stake_coins": 50, "idempotency_key": idem_key},
    )
    r2 = client.post(
        "/api/games/slots/play",
        headers=headers,
        json={"stake_coins": 50, "idempotency_key": idem_key},
    )
    assert r1.status_code == 200 and r2.status_code == 200
    assert r2.json()["idempotent_replay"] is True
    assert r1.json()["session_id"] == r2.json()["session_id"]

    # Wallet remains reconciled after all plays
    rec = client.get("/api/wallet/reconcile", headers=headers)
    assert rec.json()["is_balanced"] is True


def test_negative_balance_prevented(client):
    user_data = _register_user(client, "cautious_eve", "eve@example.com", "StrongPass!23")
    headers = {"Authorization": f"Bearer {user_data['access_token']}"}
    r = client.post("/api/games/slots/play", headers=headers, json={"stake_coins": 50000})
    assert r.status_code == 400


def test_daily_reward_and_duplicate_claim_prevented(client):
    user_data = _register_user(client, "daily_dan", "dan@example.com", "StrongPass!23")
    headers = {"Authorization": f"Bearer {user_data['access_token']}"}

    c1 = client.post("/api/rewards/daily/claim", headers=headers)
    assert c1.status_code == 200
    assert c1.json()["coins_awarded"] >= 500

    c2 = client.post("/api/rewards/daily/claim", headers=headers)
    assert c2.status_code == 409


def test_admin_access_restriction_and_versioned_probability(client):
    # Normal user forbidden from admin APIs
    user_data = _register_user(client, "normal_joe", "joe@example.com", "StrongPass!23")
    user_headers = {"Authorization": f"Bearer {user_data['access_token']}"}
    assert client.get("/api/admin/users", headers=user_headers).status_code == 403
    assert client.get("/api/analytics/overview", headers=user_headers).status_code == 403

    # Super admin succeeds
    admin_data = _login_admin(client)
    admin_headers = {"Authorization": f"Bearer {admin_data['access_token']}"}

    games = client.get("/api/admin/games", headers=admin_headers)
    assert games.status_code == 200
    slots_game = next(g for g in games.json()["games"] if g["slug"] == "slots")

    # Create versioned probability config
    pv = client.post(
        "/api/admin/probabilities",
        headers=admin_headers,
        json={
            "game_id": slots_game["id"],
            "game_mode": "standard",
            "user_win_probability": 0.45,
            "system_win_probability": 0.55,
            "draw_probability": 0.0,
            "rtp_percentage": 96.5,
            "change_reason": "Automated test transparency update",
        },
    )
    assert pv.status_code == 201, pv.text
    assert pv.json()["version_number"] == 2

    # Wallet admin idempotent credit
    adj_idem = "admin-test-credit-001"
    a1 = client.post(
        "/api/admin/wallets/adjust",
        headers=admin_headers,
        json={
            "user_id": user_data["user"]["id"],
            "entry_type": "credit",
            "amount": 500,
            "reason": "Test promo grant",
            "idempotency_key": adj_idem,
        },
    )
    a2 = client.post(
        "/api/admin/wallets/adjust",
        headers=admin_headers,
        json={
            "user_id": user_data["user"]["id"],
            "entry_type": "credit",
            "amount": 500,
            "reason": "Test promo grant",
            "idempotency_key": adj_idem,
        },
    )
    assert a1.status_code == 200 and a2.status_code == 200
    assert a2.json()["idempotent_replay"] is True

    # Audit log recorded
    logs = client.get("/api/admin/audit-logs", headers=admin_headers)
    assert logs.status_code == 200
    actions = [x["action"] for x in logs.json()["items"]]
    assert "PROBABILITY_CONFIG_VERSIONED" in actions
    assert "WALLET_ADJUSTED" in actions

    # Analytics overview works
    ov = client.get("/api/analytics/overview?range=30d", headers=admin_headers)
    assert ov.status_code == 200
    assert ov.json()["data_source"] == "real_database_metrics"
    assert ov.json()["kpis"]["total_users"] >= 4
