import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  HelpCircle,
  History,
  Maximize2,
  Minimize2,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import api from '../../services/api';
import { Badge, fmtCoins } from '../../components/UI';
import { VirtualBalance } from './CasinoChips';
import { soundController } from './SoundController';

export function GameHeader({
  title,
  category,
  versionNumber,
  balance,
  isAuthenticated,
  onOpenHelp,
  onOpenHistory,
}) {
  const [muted, setMuted] = useState(soundController.isMuted());
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleSound = () => setMuted(soundController.toggle());

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-2 border-b border-amber-500/25 bg-[#050807]/92 px-3 backdrop-blur-md sm:px-5">
      <div className="flex min-w-0 items-center gap-2.5">
        <Link
          to="/lobby"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-500/25 bg-black/50 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition hover:border-amber-400/60"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Back to Games</span>
        </Link>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate font-display text-sm font-bold gold-gradient-text sm:text-base">{title}</h1>
            {category && <span className="hidden rounded border border-amber-500/30 px-1.5 py-0.5 text-[10px] text-amber-300/90 md:inline">{category}</span>}
            {versionNumber && <span className="hidden text-[10px] text-zinc-500 lg:inline">v{versionNumber}</span>}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {isAuthenticated ? (
          <VirtualBalance balance={balance} />
        ) : (
          <Link to="/login" className="gold-btn rounded-full px-3 py-1 text-xs">
            Sign In to Play
          </Link>
        )}
        <button
          type="button"
          onClick={toggleSound}
          title={muted ? 'Unmute Sound' : 'Mute Sound'}
          className="rounded-lg border border-zinc-800 bg-black/50 p-1.5 text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-200"
        >
          {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-amber-300" />}
        </button>
        <button
          type="button"
          onClick={onOpenHelp}
          title="Rules & Disclosed Odds"
          className="rounded-lg border border-zinc-800 bg-black/50 p-1.5 text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-200"
        >
          <HelpCircle className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onOpenHistory}
          title="Game History"
          className="rounded-lg border border-zinc-800 bg-black/50 p-1.5 text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-200"
        >
          <History className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          className="hidden rounded-lg border border-zinc-800 bg-black/50 p-1.5 text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-200 sm:inline-flex"
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}

export function GameHistoryPanel({ open, onClose, gameSlug, gameName, refreshKey }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api
      .get(`/games/history/me?game_slug=${gameSlug}&page=1&page_size=25`)
      .then((r) => setItems(r.data.items || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [open, gameSlug, refreshKey]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-amber-500/25 bg-[#090d0b] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-amber-200">Your Round History</h2>
                <p className="text-[11px] text-zinc-400">{gameName} • Private to your account</p>
              </div>
              <button onClick={onClose} className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {loading ? (
                <p className="py-8 text-center text-xs text-zinc-400">Loading recent rounds...</p>
              ) : items.length === 0 ? (
                <p className="py-8 text-center text-xs text-zinc-500">No rounds played in this game yet.</p>
              ) : (
                items.map((row) => (
                  <div key={row.session_id} className="rounded-xl border border-zinc-800/90 bg-black/45 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] text-zinc-500">#{row.session_id.slice(0, 8)}</span>
                      <Badge tone={row.outcome === 'win' ? 'green' : row.outcome === 'push' ? 'gold' : 'red'}>
                        {row.outcome.toUpperCase()} {row.multiplier}x
                      </Badge>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span className="text-zinc-400">Used: <strong className="text-zinc-200">{fmtCoins(row.stake_coins)}</strong></span>
                      <span className="text-zinc-400">Awarded: <strong className="text-amber-300">{fmtCoins(row.payout_coins)}</strong></span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-zinc-500">
                      <span>Config v{row.config_version_number}</span>
                      <span>{new Date(row.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ResultAnimation({ result }) {
  if (!result) return null;
  const isWin = result.outcome === 'win';
  const isPush = result.outcome === 'push';

  return (
    <motion.div
      key={result.session_id}
      initial={{ scale: 0.88, opacity: 0, y: 10 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      transition={{ duration: 0.3, type: 'spring' }}
      className={`inline-flex flex-wrap items-center justify-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold shadow-lg ${
        isWin
          ? 'border-emerald-400/60 bg-emerald-950/80 text-emerald-200 shadow-emerald-500/20'
          : isPush
          ? 'border-amber-400/60 bg-amber-950/80 text-amber-200'
          : 'border-rose-500/50 bg-rose-950/75 text-rose-200'
      }`}
    >
      {isWin && <Sparkles className="h-3.5 w-3.5 text-amber-300" />}
      <span>{isWin ? 'WIN' : isPush ? 'PUSH' : 'NO WIN'}</span>
      <span>•</span>
      <span>{result.multiplier}x</span>
      <span>•</span>
      <span className="font-display text-amber-300">+{fmtCoins(result.payout_coins)} VCOIN</span>
    </motion.div>
  );
}

export function GameActionPanel({ children, className = '' }) {
  return (
    <div
      className={`rounded-2xl border border-amber-500/25 bg-[#060a08]/90 px-4 py-3.5 shadow-2xl backdrop-blur-md ${className}`}
    >
      {children}
    </div>
  );
}

export function GameHelpModal({ open, onClose, game, lastResult }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
          />
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            className="relative z-10 w-full max-w-lg rounded-2xl border border-amber-500/35 bg-[#0b0f0d] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold gold-gradient-text">{game?.name} — Rules & Odds</h2>
                <p className="text-[11px] text-zinc-400">Free-to-play social gaming simulation • No real money</p>
              </div>
              <button onClick={onClose} className="rounded-lg p-1 text-zinc-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-zinc-300">{game?.rules_text}</p>
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-amber-500/20 bg-black/50 p-3 text-center text-xs">
              <div>
                <p className="text-[10px] text-zinc-400">User Win Prob</p>
                <p className="font-bold text-emerald-400">
                  {((game?.probability?.user_win_probability || 0) * 100).toFixed(2)}%
                </p>
              </div>
              <div>
                <p className="text-[10px] text-zinc-400">System Win Prob</p>
                <p className="font-bold text-rose-300">
                  {((game?.probability?.system_win_probability || 0) * 100).toFixed(2)}%
                </p>
              </div>
              <div>
                <p className="text-[10px] text-zinc-400">Theoretical RTP</p>
                <p className="font-bold text-amber-300">{game?.probability?.rtp_percentage}%</p>
              </div>
            </div>
            <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-950/20 p-3 text-[11px] text-zinc-300">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-emerald-300">
                <ShieldCheck className="h-4 w-4" /> CSPRNG Fairness Proof (Config v{game?.probability?.version_number})
              </div>
              {lastResult?.fairness_hash ? (
                <div className="space-y-1 break-all font-mono text-[10px] text-zinc-400">
                  <p>Hash: {lastResult.fairness_hash}</p>
                  <p>Nonce: {lastResult.verification_nonce}</p>
                </div>
              ) : (
                <p className="text-zinc-400">Play a round to inspect its server-generated SHA-256 hash and nonce.</p>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function GameLayout({ variant = 'felt', children }) {
  return (
    <div
      className={`flex min-h-screen flex-col overflow-x-hidden text-zinc-100 ${
        variant === 'obsidian' ? 'casino-obsidian-bg' : 'casino-felt-bg'
      }`}
    >
      {children}
    </div>
  );
}
