import React from 'react';
import { motion } from 'framer-motion';

export default function DiceComponent({ value = 50, rolling = false, outcome }) {
  const display = typeof value === 'number' ? value.toFixed(2) : '50.00';
  const [whole, dec] = display.split('.');

  return (
    <div className="dice-scene flex flex-col items-center gap-4">
      <div className="flex items-center gap-5 sm:gap-7">
        {[
          { label: whole.padStart(2, '0'), delay: 0 },
          { label: dec.padStart(2, '0'), delay: 0.08 },
        ].map((die, idx) => (
          <motion.div
            key={idx}
            initial={false}
            animate={
              rolling
                ? { rotateX: 360, rotateY: 180, scale: 1.06 }
                : { rotateX: 0, rotateY: 0, scale: 1 }
            }
            transition={{ duration: 0.45, delay: die.delay, type: 'spring' }}
            className={`relative flex h-24 w-24 items-center justify-center rounded-2xl border-2 shadow-[0_18px_36px_rgba(0,0,0,0.7),inset_0_3px_8px_rgba(255,255,255,0.22)] sm:h-28 sm:w-28 ${
              rolling ? 'animate-dice-tumble' : ''
            } ${
              outcome === 'win'
                ? 'border-emerald-300 bg-gradient-to-br from-[#0e4b34] via-[#072b1e] to-[#04140e]'
                : outcome === 'loss'
                ? 'border-rose-400 bg-gradient-to-br from-[#4d1420] via-[#270910] to-[#120408]'
                : 'border-amber-300/80 bg-gradient-to-br from-[#2a2314] via-[#14110b] to-[#080705]'
            }`}
          >
            {/* Corner decorative pips */}
            <span className="absolute left-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-amber-300/60" />
            <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-amber-300/60" />
            <span className="absolute bottom-2.5 left-2.5 h-1.5 w-1.5 rounded-full bg-amber-300/60" />
            <span className="absolute bottom-2.5 right-2.5 h-1.5 w-1.5 rounded-full bg-amber-300/60" />
            <span className="font-display text-4xl font-bold gold-gradient-text sm:text-5xl">
              {die.label}
            </span>
          </motion.div>
        ))}
      </div>
      <div className="text-center">
        <p className="font-display text-2xl font-bold text-amber-200">{display}</p>
        <p className="text-[10px] uppercase tracking-[0.22em] text-zinc-400">
          Server CSPRNG Roll (0.00 – 99.99)
        </p>
      </div>
    </div>
  );
}
