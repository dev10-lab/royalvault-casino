import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Coins } from 'lucide-react';
import { fmtCoins } from '../../components/UI';
import { soundController } from './SoundController';

export const CHIP_STYLES = {
  10: 'from-slate-100 via-slate-200 to-slate-400 border-slate-600 text-slate-900',
  50: 'from-sky-400 via-sky-500 to-sky-700 border-sky-200 text-white',
  100: 'from-emerald-400 via-emerald-600 to-emerald-800 border-emerald-200 text-white',
  500: 'from-rose-400 via-rose-600 to-rose-800 border-rose-200 text-white',
  1000: 'from-amber-200 via-amber-500 to-amber-700 border-amber-100 text-zinc-950',
};

export function CasinoChip({ value = 100, selected = false, onClick, size = 'md', disabled = false }) {
  const sizes = {
    sm: 'h-10 w-10 text-[10px]',
    md: 'h-12 w-12 text-xs sm:h-14 sm:w-14 sm:text-sm',
    lg: 'h-16 w-16 text-sm',
  };
  const palette = CHIP_STYLES[value] || CHIP_STYLES[100];

  const handleClick = () => {
    if (disabled) return;
    soundController.chip();
    onClick?.(value);
  };

  return (
    <motion.button
      type="button"
      whileTap={disabled ? undefined : { scale: 0.9 }}
      whileHover={disabled ? undefined : { y: -3 }}
      onClick={handleClick}
      disabled={disabled}
      className={`relative flex shrink-0 items-center justify-center rounded-full border-4 border-dashed bg-gradient-to-br font-display font-bold transition ${palette} ${
        sizes[size] || sizes.md
      } ${selected ? 'chip-3d-selected scale-105' : 'chip-3d opacity-90 hover:opacity-100'} ${
        disabled ? 'cursor-not-allowed opacity-35 grayscale' : 'cursor-pointer'
      }`}
    >
      <span className="flex h-[74%] w-[74%] items-center justify-center rounded-full border border-white/40 bg-black/25 backdrop-blur-[1px]">
        {value >= 1000 ? `${value / 1000}K` : value}
      </span>
    </motion.button>
  );
}

export function ChipSelector({
  value,
  onChange,
  balance,
  minCoins = 10,
  maxCoins = 5000,
  denominations = [10, 50, 100, 500, 1000],
  allocationLabel = 'Selected Stake',
}) {
  const filtered = denominations.filter((d) => d >= minCoins && d <= maxCoins);
  const insufficient = typeof balance === 'number' && value > balance;

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
        {filtered.map((denom) => (
          <CasinoChip
            key={denom}
            value={denom}
            selected={Number(value) === denom}
            disabled={typeof balance === 'number' && denom > balance && Number(value) !== denom}
            onClick={(v) => onChange(v)}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 text-[11px]">
        <span className="rounded-full border border-amber-500/30 bg-black/45 px-3 py-1 text-amber-200">
          {allocationLabel}: <strong className="font-display">{fmtCoins(value)} VCOIN</strong>
        </span>
        <span className="text-zinc-400">
          Limits: {fmtCoins(minCoins)}–{fmtCoins(maxCoins)}
        </span>
        {insufficient && (
          <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 font-medium text-rose-300">
            <AlertTriangle className="h-3 w-3" />
            Insufficient balance
          </span>
        )}
      </div>
    </div>
  );
}

export function VirtualBalance({ balance }) {
  return (
    <div className="flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-black/55 px-3 py-1.5 text-xs font-semibold text-amber-200 shadow-inner sm:text-sm">
      <Coins className="h-4 w-4 text-amber-400" />
      <span className="font-display tracking-wide">{fmtCoins(balance)}</span>
      <span className="hidden text-[10px] uppercase tracking-wider text-amber-400/80 sm:inline">VCOIN</span>
    </div>
  );
}
