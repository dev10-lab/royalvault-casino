import React from 'react';
import { motion } from 'framer-motion';
import { Loader2, ShieldAlert } from 'lucide-react';

export function GlassCard({ children, className = '', hover = false, ...rest }) {
  return (
    <div
      className={`glass-panel rounded-2xl ${hover ? 'glass-panel-hover' : ''} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

export function GoldButton({ children, className = '', loading = false, disabled = false, ...rest }) {
  return (
    <button
      disabled={disabled || loading}
      className={`gold-btn inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm shadow-gold ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function GhostButton({ children, className = '', ...rest }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl border border-amber-500/25 bg-obsidian-850/80 px-4 py-2 text-sm font-medium text-amber-200 transition hover:border-amber-400/50 hover:bg-obsidian-800 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Badge({ children, tone = 'gold', className = '' }) {
  const styles = {
    gold: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    green: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    red: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
    zinc: 'border-zinc-700 bg-zinc-800/70 text-zinc-300',
    blue: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[tone] || styles.gold} ${className}`}
    >
      {children}
    </span>
  );
}

export function StatCard({ label, value, sub, icon: Icon, trend }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="glass-panel rounded-2xl p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">{label}</p>
          <p className="mt-2 font-display text-2xl font-bold text-amber-200">{value}</p>
          {sub && <p className="mt-1 text-xs text-zinc-400">{sub}</p>}
          {trend && <p className="mt-1 text-xs font-medium text-emerald-400">{trend}</p>}
        </div>
        {Icon && (
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10 text-amber-400">
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </motion.div>
  );
}

export function LoadingScreen({ message = 'Loading RoyalVault...' }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
      <div className="relative flex h-12 w-12 items-center justify-center">
        <div className="absolute inset-0 animate-spin rounded-full border-2 border-amber-500/20 border-t-amber-400" />
        <span className="font-display text-sm font-bold text-amber-300">R</span>
      </div>
      <p className="text-sm text-zinc-400">{message}</p>
    </div>
  );
}

export function SocialDisclaimerBanner({ compact = false }) {
  return (
    <div
      className={`flex items-start gap-2.5 rounded-xl border border-amber-500/20 bg-amber-500/5 text-amber-200/90 ${
        compact ? 'px-3 py-2 text-[11px]' : 'px-4 py-3 text-xs'
      }`}
    >
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
      <p>
        <strong>Virtual Social Gaming Only:</strong> All coins are virtual with{' '}
        <strong>no monetary value</strong>. No real-money betting, crypto deposits, withdrawals, or
        redeemable prizes are enabled on this platform.
      </p>
    </div>
  );
}

export function fmtCoins(n) {
  return Number(n || 0).toLocaleString();
}
