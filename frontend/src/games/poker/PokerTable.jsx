import React from 'react';
import { Coins } from 'lucide-react';
import { fmtCoins } from '../../components/UI';

const SEATS = [
  { pos: 'top-3 left-1/2 -translate-x-1/2', name: 'Dealer', role: 'House', isDealer: true },
  { pos: 'top-1/2 left-3 -translate-y-1/2', name: 'Seat 2', role: 'Virtual', hiddenMobile: true },
  { pos: 'top-1/2 right-3 -translate-y-1/2', name: 'Seat 3', role: 'Virtual', hiddenMobile: true },
];

export default function PokerTable({ pot = 0, statusText, children }) {
  return (
    <div className="casino-table-rail relative overflow-hidden rounded-[2.5rem] bg-[radial-gradient(ellipse_at_center,#10563b_0%,#082d1f_58%,#04130d_100%)] px-4 py-12 sm:px-12 sm:py-16">
      {/* Inner gold oval line */}
      <div className="pointer-events-none absolute inset-4 rounded-[2rem] border border-amber-400/25 sm:inset-7 sm:rounded-[3rem]" />

      {/* Virtual seating positions */}
      {SEATS.map((seat) => (
        <div
          key={seat.name}
          className={`absolute ${seat.pos} ${
            seat.hiddenMobile ? 'hidden lg:flex' : 'flex'
          } items-center gap-2 rounded-full border border-amber-500/30 bg-black/55 px-3 py-1 backdrop-blur-xs`}
        >
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
              seat.isDealer ? 'bg-amber-400 text-zinc-950' : 'bg-zinc-800 text-zinc-200'
            }`}
          >
            {seat.isDealer ? 'D' : seat.name.slice(-1)}
          </span>
          <div className="text-[10px] leading-tight">
            <p className="font-semibold text-zinc-200">{seat.name}</p>
            <p className="text-zinc-500">{seat.role}</p>
          </div>
        </div>
      ))}

      <div className="relative z-10 flex flex-col items-center gap-5">
        {/* Pot Display */}
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/45 bg-black/60 px-4 py-1.5 shadow-lg">
          <Coins className="h-4 w-4 text-amber-400" />
          <span className="text-xs text-zinc-300">Pot:</span>
          <span className="font-display text-sm font-bold text-amber-200">{fmtCoins(pot)} VCOIN</span>
        </div>

        {children}

        {statusText && (
          <p className="text-[11px] uppercase tracking-[0.22em] text-amber-200/75">{statusText}</p>
        )}
      </div>
    </div>
  );
}
