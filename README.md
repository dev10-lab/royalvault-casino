# RoyalVault — Complete Social Casino Gaming Platform

> **IMPORTANT DISCLAIMER**: RoyalVault is a **free-to-play virtual-coin social gaming platform**. All coins (`VCOIN`) have **no monetary value**, cannot be redeemed, withdrawn, or exchanged for cash or cryptocurrency. Real-money betting, crypto deposits, crypto withdrawals, and payment-to-game integrations are **permanently disabled** by design.

## 1. Architecture & Tech Stack

**Modular Monolith** optimized for **free-tier cloud hosting** (no Redis, no mandatory background workers, no Docker required):

- **Frontend**: React 18 + Vite, JavaScript, Tailwind CSS (Black & Gold luxury glassmorphism), Framer Motion, Recharts, React Router, Axios
- **Backend**: Python FastAPI, SQLAlchemy 2, Pydantic v2, PyJWT, bcrypt, Alembic migrations
- **Database**: Neon PostgreSQL Free Tier (SQLite supported locally for zero-setup development & tests)
- **Free Cloud Hosting**:
  - Frontend: **Cloudflare Pages** (`public/_redirects`, `public/_headers`, `wrangler.toml`)
  - Backend: **Render Free Web Service** (`backend/render.yaml`, `backend/Procfile`)
  - Database: **Neon PostgreSQL Free Tier**

## 2. Features Implemented

### User Application (14 Pages)
- Home Dashboard, Register, Login, Forgot Password / Reset, Email Verification
- User Profile, Game Lobby, Game Details & Play
- Virtual Wallet (immutable ledger, atomic transactions, idempotency, reconciliation)
- Game History, Leaderboard, Daily Rewards (streak bonuses), Notifications, Security Settings (password change & JWT session revocation)

### Server-Authoritative Game Engine (6 Games)
All outcomes are computed strictly on the server using Python's `secrets` CSPRNG (never influenced by user identity, balance, prior wins, or prior losses). Every round records a SHA-256 commitment hash and nonce in `rng_audit_logs`:
1. **Royal Gold Slots** (`/games/slots`)
2. **Obsidian Roulette** (`/games/roulette`)
3. **Velvet Blackjack** (`/games/blackjack`)
4. **High-Roller Video Poker** (`/games/poker`)
5. **Golden Dice** (`/games/dice`)
6. **Goldline Crash** (`/games/crash`)

### Admin Dashboard (Separate Layout, RBAC Enforced)
- Analytics Command Center (Recharts, KPIs, Theoretical vs Observed odds, Today/7d/30d filters)
- User Management (search, filter, activate/deactivate, suspicious flag)
- Game Management & Configuration (limits, rules, enable/disable)
- **Versioned Probability Configuration** (every change creates a new immutable version; old sessions retain their original version)
- Virtual Wallet Management (audited manual credits/debits with idempotency)
- Rewards Management, Admin & CSPRNG Audit Logs, Roles & Permissions, System Settings

### Disabled Crypto / Payment Boundary
- `/api/payments/status` reports `payments_enabled: false`, `crypto_enabled: false`.
- `/api/payments/crypto/deposit`, `/withdraw`, and `/redeem` return HTTP `403 Forbidden`.

## 3. Normalized Database Schema (20 Tables)
`users`, `roles`, `user_roles`, `user_profiles`, `user_sessions`, `games`, `game_configurations`, `game_configuration_versions`, `game_sessions`, `game_results`, `wallets`, `wallet_ledger`, `daily_rewards`, `achievements`, `leaderboard`, `notifications`, `admin_audit_logs`, `game_statistics`, `rng_audit_logs`, `app_settings`.

## 4. Local Development Setup

### Backend
```bash
cd casino-platform/backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# For instant local SQLite dev, set in .env:
# DATABASE_URL=sqlite:///./casino_dev.db

alembic upgrade head
uvicorn app.main:app --reload --port 8000
```
- API Docs: `http://localhost:8000/api/docs`
- Health Check: `http://localhost:8000/api/health`
- Default Seeded Super Admin (change immediately in production!):
  - Email: `admin@royalvault.local`
  - Password: `ChangeMeAdmin!2026`

### Frontend
```bash
cd casino-platform/frontend
npm install
cp .env.example .env
npm run dev
```
- Open `http://localhost:5173` (Vite proxies `/api` to `http://127.0.0.1:8000`).

### Run Automated Backend Tests
```bash
cd casino-platform/backend
.venv\Scripts\python.exe -m pytest -v
```

## 5. Free-Tier Cloud Deployment

### A. Neon PostgreSQL (Database)
1. Create a free project on Neon.tech.
2. Copy the PostgreSQL connection string (`postgresql://...sslmode=require`).

### B. Render Free Web Service (Backend)
1. Push `casino-platform/` to GitHub.
2. In Render, create a new **Web Service** using Blueprint (`backend/render.yaml`) or manually with:
   - Root Directory: `backend`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1`
   - Health Check Path: `/api/health`
3. Set environment variables: `DATABASE_URL`, `JWT_SECRET_KEY`, `FRONTEND_URL` (your Cloudflare Pages URL), `ENVIRONMENT=production`.

### C. Cloudflare Pages (Frontend)
1. Connect your GitHub repository to Cloudflare Pages.
2. Build settings:
   - Root directory: `frontend`
   - Build command: `npm run build`
   - Output directory: `dist`
3. Set environment variable:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`
4. `public/_redirects` handles SPA client-side routing automatically.

## 6. Free-Tier Limitations Note
Free tiers sleep after inactivity (Render cold starts may take 30–60s; the frontend Axios client includes automatic retry and extended timeouts). Do not rely on free hosting for guaranteed 24/7 uptime or unlimited concurrency.
