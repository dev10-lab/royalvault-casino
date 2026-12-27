import React from 'react';
import { motion } from 'framer-motion';

export const SLOT_SYMBOLS = {
  crown: { emoji: '👑', label: 'Crown', mult: '25x', bg: 'from-amber-900/50 to-obsidian-950' },
  diamond: { emoji: '💎', label: 'Diamond', mult: '12x', bg: 'from-sky-950/60 to-obsidian-950' },
  seven: { emoji: '7️⃣', label: 'Lucky 7', mult: '8x', bg: 'from-rose-950/60 to-obsidian-950' },
  bar: { emoji: '🟨', label: 'Gold Bar', mult: '5x', bg: 'from-yellow-950/50 to-obsidian-950' },
  bell: { emoji: '🔔', label: 'Bell', mult: '3.5x', bg: 'from-amber-950/60 to-obsidian-950' },
  cherry: { emoji: '🍒', label: 'Cherry', mult: '2x', bg: 'from-red-950/50 to-obsidian-950' },
};

export default function SlotReel({ symbol, spinning, winning, delay = 0, spinKey }) {
  const info = SLOT_SYMBOLS[symbol] || SLOT_SYMBOLS.crown;

  return (
    <div
      className={`relative flex h-32 w-24 items-center justify-center overflow-hidden rounded-2xl border-2 bg-gradient-to-b shadow-[inset_0_12px_26px_rgba(0,0,0,0.85)] transition sm:h-44 sm:w-36 ${
        info.bg
      } ${
        winning
          ? 'border-amber-300 win-line-glow'
          : 'border-amber-500/45'
      }`}
    >
      {/* Top & bottom glass reel shadow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-8 bg-gradient-to-b from-black/80 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-8 bg-gradient-to-t from-black/80 to-transparent" />

      {spinning ? (
        <div className="animate-reel-spin flex flex-col items-center gap-4 opacity-80">
          <span className="text-4xl sm:text-5xl">👑</span>
          <span className="text-4xl sm:text-5xl">💎</span>
          <span className="text-4xl sm:text-5xl">7️⃣</span>
        </div>
      ) : (
        <motion.div
          key={`${spinKey}-${symbol}`}
          initial={{ y: -48, opacity: 0.35, scale: 0.9 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ delay, duration: 0.38, type: 'spring', stiffness: 260, damping: 18 }}
          className="flex flex-col items-center gap-1"
        >
          <span className="text-5xl drop-shadow-[0_4px_12px_rgba(0,0,0,0.75)] sm:text-6xl">
            {info.emoji}
          </span>
          <span className="font-display text-[10px] uppercase tracking-[0.2em] text-amber-200/80">
            {info.label}
          </span>
        </motion.div>
      )}
    </div>
  );
}
