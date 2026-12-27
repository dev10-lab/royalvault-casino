import React from 'react';
import { motion } from 'framer-motion';

export function PlayingCard({ card, faceDown = false, delay = 0, size = 'md' }) {
  const sizes = {
    sm: 'h-20 w-14 text-xs p-1.5',
    md: 'h-28 w-20 text-sm p-2 sm:h-32 sm:w-22',
    lg: 'h-32 w-24 text-base p-2.5 sm:h-36 sm:w-26',
  };

  if (faceDown || !card) {
    return (
      <motion.div
        initial={{ y: -26, opacity: 0, rotate: -6 }}
        animate={{ y: 0, opacity: 1, rotate: 0 }}
        transition={{ delay, duration: 0.28 }}
        className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-amber-300/70 bg-gradient-to-br from-[#2a0c14] via-[#17090f] to-[#0d070a] shadow-2xl ${
          sizes[size] || sizes.md
        }`}
      >
        <div className="absolute inset-1 rounded-lg border border-amber-400/40 bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.18),transparent_70%)]" />
        <span className="font-display text-lg font-bold text-amber-300/90">RV</span>
      </motion.div>
    );
  }

  const isRed = card.suit === '♥' || card.suit === '♦';

  return (
    <motion.div
      initial={{ y: -28, rotateY: 90, opacity: 0 }}
      animate={{ y: 0, rotateY: 0, opacity: 1 }}
      transition={{ delay, duration: 0.32, type: 'spring', stiffness: 220, damping: 20 }}
      className={`relative flex shrink-0 flex-col justify-between rounded-xl border-2 border-amber-300/60 bg-gradient-to-br from-[#fffdf7] via-[#f7f2e4] to-[#e9e0c9] shadow-[0_10px_24px_rgba(0,0,0,0.6)] ${
        sizes[size] || sizes.md
      }`}
    >
      <div className={`flex flex-col leading-none font-bold ${isRed ? 'text-rose-600' : 'text-zinc-900'}`}>
        <span>{card.rank}</span>
        <span className="text-[10px]">{card.suit}</span>
      </div>
      <span className={`self-center text-3xl leading-none sm:text-4xl ${isRed ? 'text-rose-600' : 'text-zinc-900'}`}>
        {card.suit}
      </span>
      <div className={`rotate-180 self-end leading-none font-bold ${isRed ? 'text-rose-600' : 'text-zinc-900'}`}>
        <span>{card.rank}</span>
        <span className="block text-[10px]">{card.suit}</span>
      </div>
    </motion.div>
  );
}

export function CardDeck({ label = 'Shoe' }) {
  return (
    <div className="hidden flex-col items-center gap-1 sm:flex">
      <div className="relative h-20 w-14">
        <div className="absolute left-1 top-1 h-20 w-14 rounded-lg border border-amber-500/40 bg-[#1a0a10]" />
        <div className="absolute left-0.5 top-0.5 h-20 w-14 rounded-lg border border-amber-400/50 bg-[#220c14]" />
        <div className="absolute inset-0 flex items-center justify-center rounded-lg border-2 border-amber-300/70 bg-gradient-to-br from-[#34101b] to-[#12070a] shadow-lg">
          <span className="font-display text-xs font-bold text-amber-300">RV</span>
        </div>
      </div>
      <span className="text-[9px] uppercase tracking-widest text-amber-200/70">{label}</span>
    </div>
  );
}

export function DealerArea({ title = 'Dealer', score, children }) {
  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="flex items-center gap-2">
        <span className="font-display text-xs uppercase tracking-[0.22em] text-amber-200/80">{title}</span>
        {score !== undefined && score !== null && (
          <span className="rounded-full border border-amber-400/40 bg-black/60 px-2.5 py-0.5 text-xs font-bold text-amber-200">
            {score}
          </span>
        )}
      </div>
      <div className="flex min-h-[7rem] flex-wrap items-center justify-center gap-2">{children}</div>
    </div>
  );
}

export function PlayerArea({ title = 'Player', score, children }) {
  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="flex min-h-[7rem] flex-wrap items-center justify-center gap-2">{children}</div>
      <div className="flex items-center gap-2">
        <span className="font-display text-xs uppercase tracking-[0.22em] text-emerald-200/90">{title}</span>
        {score !== undefined && score !== null && (
          <span className="rounded-full border border-emerald-400/50 bg-black/60 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
            {score}
          </span>
        )}
      </div>
    </div>
  );
}
