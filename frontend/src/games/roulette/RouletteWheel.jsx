import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

export const EURO_WHEEL_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

export const RED_SET = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

export function getNumberColor(num) {
  if (num === 0) return 'green';
  return RED_SET.has(num) ? 'red' : 'black';
}

export default function RouletteWheel({ winningNumber, winningColor, spinning, spinKey }) {
  const targetRotation = useMemo(() => {
    if (winningNumber === undefined || winningNumber === null) return 0;
    const idx = EURO_WHEEL_ORDER.indexOf(Number(winningNumber));
    const slice = 360 / EURO_WHEEL_ORDER.length;
    return 1440 + (360 - idx * slice);
  }, [winningNumber, spinKey]);

  const segments = useMemo(() => {
    const count = EURO_WHEEL_ORDER.length;
    const slice = 360 / count;
    return EURO_WHEEL_ORDER.map((num, idx) => {
      const a1 = ((idx * slice - slice / 2 - 90) * Math.PI) / 180;
      const a2 = (((idx + 1) * slice - slice / 2 - 90) * Math.PI) / 180;
      const rOuter = 116;
      const rInner = 78;
      const x1 = 130 + rOuter * Math.cos(a1);
      const y1 = 130 + rOuter * Math.sin(a1);
      const x2 = 130 + rOuter * Math.cos(a2);
      const y2 = 130 + rOuter * Math.sin(a2);
      const x3 = 130 + rInner * Math.cos(a2);
      const y3 = 130 + rInner * Math.sin(a2);
      const x4 = 130 + rInner * Math.cos(a1);
      const y4 = 130 + rInner * Math.sin(a1);
      const midAngle = (idx * slice - 90) * (Math.PI / 180);
      const tx = 130 + 100 * Math.cos(midAngle);
      const ty = 130 + 100 * Math.sin(midAngle);
      const color = getNumberColor(num);
      const fill = color === 'green' ? '#047857' : color === 'red' ? '#9f1239' : '#141419';
      return {
        num,
        fill,
        d: `M ${x1} ${y1} A ${rOuter} ${rOuter} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${rInner} ${rInner} 0 0 0 ${x4} ${y4} Z`,
        tx,
        ty,
        rot: idx * slice,
      };
    });
  }, []);

  return (
    <div className="relative flex h-60 w-60 items-center justify-center sm:h-64 sm:w-64">
      {/* Static gold pointer */}
      <div className="absolute top-0 z-20 h-0 w-0 -translate-y-1 border-x-[8px] border-t-[16px] border-x-transparent border-t-amber-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]" />

      {/* Outer mahogany/gold rim */}
      <div className="absolute inset-0 rounded-full border-[6px] border-[#3d2614] bg-gradient-to-br from-[#2a1b0f] to-[#0a0705] shadow-[0_14px_40px_rgba(0,0,0,0.85),0_0_24px_rgba(212,175,55,0.22)]" />

      {/* Rotating wheel SVG */}
      <motion.svg
        key={spinKey || 'wheel'}
        viewBox="0 0 260 260"
        initial={{ rotate: 0 }}
        animate={{ rotate: spinning ? 1080 : targetRotation }}
        transition={
          spinning
            ? { duration: 1.4, ease: 'linear', repeat: Infinity }
            : { duration: 2.2, ease: [0.16, 1, 0.3, 1] }
        }
        className="relative z-10 h-[92%] w-[92%]"
      >
        <circle cx="130" cy="130" r="122" fill="#1b140d" stroke="#d4af37" strokeWidth="3" />
        {segments.map((seg) => (
          <g key={seg.num}>
            <path d={seg.d} fill={seg.fill} stroke="#d4af37" strokeOpacity="0.45" strokeWidth="0.8" />
            <text
              x={seg.tx}
              y={seg.ty}
              fill="#f9fafb"
              fontSize="7.5"
              fontWeight="700"
              textAnchor="middle"
              dominantBaseline="central"
              transform={`rotate(${seg.rot}, ${seg.tx}, ${seg.ty})`}
            >
              {seg.num}
            </text>
          </g>
        ))}
        {/* Center turret */}
        <circle cx="130" cy="130" r="72" fill="url(#turretBg)" stroke="#d4af37" strokeWidth="2.5" />
        <defs>
          <radialGradient id="turretBg">
            <stop offset="0%" stopColor="#1e3d2f" />
            <stop offset="100%" stopColor="#091510" />
          </radialGradient>
        </defs>
      </motion.svg>

      {/* Center Winning Number Display */}
      <div className="absolute z-20 flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 border-amber-400/70 bg-black/75 shadow-inner backdrop-blur-xs">
        <span
          className={`font-display text-3xl font-bold ${
            winningColor === 'red'
              ? 'text-rose-400'
              : winningColor === 'green'
              ? 'text-emerald-400'
              : 'text-amber-200'
          }`}
        >
          {winningNumber !== undefined && winningNumber !== null ? winningNumber : '0'}
        </span>
        <span className="text-[9px] uppercase tracking-[0.2em] text-zinc-400">
          {winningColor || 'European'}
        </span>
      </div>

      {/* Orbiting ivory ball */}
      <motion.div
        animate={{ rotate: spinning ? -1440 : 0 }}
        transition={spinning ? { duration: 1.0, ease: 'linear', repeat: Infinity } : { duration: 0.5 }}
        className="pointer-events-none absolute inset-3 z-20"
      >
        <div className="mx-auto h-3 w-3 rounded-full bg-gradient-to-br from-white via-zinc-100 to-zinc-400 shadow-[0_0_8px_rgba(255,255,255,0.9)]" />
      </motion.div>
    </div>
  );
}
