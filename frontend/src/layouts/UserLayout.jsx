import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  Coins,
  Crown,
  Gamepad2,
  Gift,
  History,
  Home,
  LogOut,
  Menu,
  Shield,
  ShieldCheck,
  Trophy,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SocialDisclaimerBanner, fmtCoins } from '../components/UI';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: Home, end: true },
  { to: '/lobby', label: 'Game Lobby', icon: Gamepad2 },
  { to: '/wallet', label: 'Virtual Wallet', icon: Wallet },
  { to: '/rewards', label: 'Daily Rewards', icon: Gift },
  { to: '/history', label: 'Game History', icon: History },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/security', label: 'Security Settings', icon: Shield },
];

export default function UserLayout() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <Link to="/" className="flex items-center gap-2.5 px-5 py-5" onClick={() => setMobileOpen(false)}>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/40 bg-gradient-to-br from-amber-400/20 to-amber-700/20 text-amber-300 shadow-gold">
          <Crown className="h-5 w-5" />
        </div>
        <div>
          <span className="font-display text-lg font-bold tracking-wide gold-gradient-text">RoyalVault</span>
          <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-400">Social Casino</p>
        </div>
      </Link>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'border border-amber-500/35 bg-amber-500/12 text-amber-200 shadow-gold'
                  : 'text-zinc-400 hover:bg-obsidian-850 hover:text-zinc-100'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}

        {isAdmin && (
          <div className="mt-4 border-t border-zinc-800/80 pt-4">
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 rounded-xl border border-amber-400/30 bg-gradient-to-r from-amber-500/15 to-transparent px-3.5 py-2.5 text-sm font-semibold text-amber-300 transition hover:border-amber-400/60"
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Dashboard
            </Link>
          </div>
        )}
      </nav>

      <div className="border-t border-zinc-800/80 p-3">
        <SocialDisclaimerBanner compact />
        {isAuthenticated && (
          <button
            onClick={handleLogout}
            className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-obsidian-850 py-2 text-xs font-medium text-zinc-300 transition hover:border-rose-500/40 hover:text-rose-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-obsidian-950 text-zinc-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-amber-500/15 bg-obsidian-900/90 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-64 border-r border-amber-500/20 bg-obsidian-900">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1 text-zinc-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-amber-500/15 bg-obsidian-950/85 px-4 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-zinc-800 p-2 text-zinc-300 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="hidden rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300 sm:inline-flex">
              Free-to-Play Social Gaming • No Real Money
            </span>
          </div>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <Link
                  to="/wallet"
                  className="flex items-center gap-2 rounded-full border border-amber-500/35 bg-amber-500/10 px-4 py-1.5 text-sm font-semibold text-amber-200 transition hover:bg-amber-500/20"
                >
                  <Coins className="h-4 w-4 text-amber-400" />
                  <span>{fmtCoins(user?.balance)}</span>
                  <span className="hidden text-[10px] uppercase tracking-wider text-amber-400/80 sm:inline">
                    VCOIN
                  </span>
                </Link>
                <Link
                  to="/rewards"
                  className="hidden rounded-full border border-zinc-800 bg-obsidian-850 p-2 text-amber-300 transition hover:border-amber-500/40 sm:inline-flex"
                  title="Daily Rewards"
                >
                  <Gift className="h-4 w-4" />
                </Link>
                <Link
                  to="/profile"
                  className="flex items-center gap-2 rounded-full border border-zinc-800 bg-obsidian-850 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-amber-500/30"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500/20 font-bold text-amber-300">
                    {user?.username?.charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden sm:inline">{user?.username}</span>
                </Link>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-xl border border-zinc-700 px-4 py-1.5 text-sm font-medium text-zinc-200 hover:border-amber-500/40"
                >
                  Login
                </Link>
                <Link to="/register" className="gold-btn rounded-xl px-4 py-1.5 text-sm">
                  Play Free
                </Link>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
