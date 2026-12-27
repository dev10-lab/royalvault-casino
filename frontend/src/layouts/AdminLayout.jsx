import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Crown,
  FileText,
  Gamepad2,
  Gift,
  LayoutDashboard,
  LogOut,
  Menu,
  Percent,
  Settings,
  ShieldCheck,
  Sliders,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/games', label: 'Game Management', icon: Gamepad2 },
  { to: '/admin/game-config', label: 'Game Configuration', icon: Sliders },
  { to: '/admin/probabilities', label: 'Probability Config', icon: Percent },
  { to: '/admin/wallets', label: 'Virtual Wallets', icon: Wallet },
  { to: '/admin/rewards', label: 'Rewards Management', icon: Gift },
  { to: '/admin/analytics', label: 'Game Analytics', icon: BarChart3 },
  { to: '/admin/activity', label: 'User Activity', icon: Activity },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: FileText },
  { to: '/admin/roles', label: 'Roles & Permissions', icon: ShieldCheck },
  { to: '/admin/settings', label: 'System Settings', icon: Settings },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 border-b border-amber-500/15 px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/50 bg-amber-500/15 text-amber-300">
          <Crown className="h-5 w-5" />
        </div>
        <div>
          <span className="font-display text-base font-bold gold-gradient-text">RoyalVault</span>
          <p className="text-[10px] uppercase tracking-[0.2em] text-amber-400/90">Admin Console</p>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
        {ADMIN_NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition ${
                isActive
                  ? 'border border-amber-500/40 bg-amber-500/15 text-amber-200'
                  : 'text-zinc-400 hover:bg-obsidian-850 hover:text-zinc-100'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="space-y-2 border-t border-zinc-800 p-3">
        <Link
          to="/"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/25 bg-obsidian-850 py-2 text-xs font-medium text-amber-200 hover:border-amber-400/50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Player App
        </Link>
        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 py-2 text-xs text-zinc-400 hover:border-rose-500/40 hover:text-rose-300"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#050508] text-zinc-100">
      <aside className="hidden w-64 shrink-0 border-r border-amber-500/20 bg-obsidian-900 lg:block">
        <div className="sticky top-0 h-screen">{sidebar}</div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/75" onClick={() => setOpen(false)} />
          <aside className="relative z-10 w-64 border-r border-amber-500/20 bg-obsidian-900">
            <button onClick={() => setOpen(false)} className="absolute right-3 top-4 text-zinc-400">
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-amber-500/15 bg-obsidian-950/90 px-4 backdrop-blur-md lg:px-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setOpen(true)} className="rounded-lg border border-zinc-800 p-1.5 lg:hidden">
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-xs font-medium text-zinc-400">
              Social Casino Administration • Virtual Coins Only (Crypto Disabled)
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-amber-300">
              {user?.roles?.join(', ').toUpperCase()}
            </span>
            <span className="hidden text-zinc-300 sm:inline">{user?.username}</span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
