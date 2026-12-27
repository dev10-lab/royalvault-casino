import React from 'react';
import { getNumberColor } from './RouletteWheel';

const ROWS = [
  [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36],
  [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35],
  [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34],
];

export default function RouletteNumberGrid({ selection, onSelect, lastWinningNumber }) {
  const isSelected = (bet_type, bet_value) =>
    selection?.bet_type === bet_type && String(selection?.bet_value ?? '') === String(bet_value ?? '');

  const cellBase =
    'relative flex items-center justify-center rounded-md border text-xs font-bold transition select-none active:scale-95';

  return (
    <div className="w-full overflow-x-auto pb-1">
      <div className="min-w-[640px] space-y-1.5 rounded-xl border border-amber-500/30 bg-[#082419]/85 p-3 shadow-inner">
        {/* Main 0-36 grid */}
        <div className="flex gap-1.5">
          {/* Zero */}
          <button
            type="button"
            onClick={() => onSelect({ bet_type: 'number', bet_value: 0, label: 'Straight 0 (36x)' })}
            className={`${cellBase} w-12 shrink-0 border-emerald-400/50 bg-emerald-700/85 text-white hover:bg-emerald-600 ${
              isSelected('number', 0) ? 'ring-2 ring-amber-300 shadow-[0_0_16px_rgba(245,225,164,0.8)]' : ''
            } ${lastWinningNumber === 0 ? 'border-amber-300' : ''}`}
          >
            0
          </button>

          {/* 3 x 12 Numbers */}
          <div className="grid flex-1 grid-rows-3 gap-1.5">
            {ROWS.map((row, rIdx) => (
              <div key={rIdx} className="grid grid-cols-12 gap-1">
                {row.map((num) => {
                  const color = getNumberColor(num);
                  const active = isSelected('number', num);
                  const won = lastWinningNumber === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => onSelect({ bet_type: 'number', bet_value: num, label: `Straight ${num} (36x)` })}
                      className={`${cellBase} h-10 ${
                        color === 'red'
                          ? 'border-rose-400/40 bg-rose-800/90 text-white hover:bg-rose-700'
                          : 'border-zinc-600/60 bg-zinc-900/95 text-zinc-100 hover:bg-zinc-800'
                      } ${active ? 'z-10 ring-2 ring-amber-300 shadow-[0_0_16px_rgba(245,225,164,0.8)]' : ''} ${
                        won ? 'outline outline-2 outline-emerald-300' : ''
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Dozens */}
        <div className="grid grid-cols-3 gap-1.5 pl-[54px]">
          {[
            { val: 1, label: '1st 12 (3x)' },
            { val: 2, label: '2nd 12 (3x)' },
            { val: 3, label: '3rd 12 (3x)' },
          ].map((d) => (
            <button
              key={d.val}
              type="button"
              onClick={() => onSelect({ bet_type: 'dozen', bet_value: d.val, label: d.label })}
              className={`${cellBase} h-8 border-amber-500/35 bg-black/40 text-amber-200 hover:bg-amber-500/15 ${
                isSelected('dozen', d.val) ? 'ring-2 ring-amber-300 bg-amber-500/25' : ''
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        {/* Even Money Outside Bets */}
        <div className="grid grid-cols-6 gap-1.5 pl-[54px]">
          {[
            { bet_type: 'low', label: '1–18', cls: 'bg-black/40 text-zinc-100 border-amber-500/30' },
            { bet_type: 'even', label: 'EVEN', cls: 'bg-black/40 text-zinc-100 border-amber-500/30' },
            { bet_type: 'red', label: 'RED', cls: 'bg-rose-800/85 text-white border-rose-400/50' },
            { bet_type: 'black', label: 'BLACK', cls: 'bg-zinc-950 text-white border-zinc-600' },
            { bet_type: 'odd', label: 'ODD', cls: 'bg-black/40 text-zinc-100 border-amber-500/30' },
            { bet_type: 'high', label: '19–36', cls: 'bg-black/40 text-zinc-100 border-amber-500/30' },
          ].map((b) => (
            <button
              key={b.bet_type}
              type="button"
              onClick={() => onSelect({ bet_type: b.bet_type, label: `${b.label} (2x)` })}
              className={`${cellBase} h-9 ${b.cls} hover:brightness-110 ${
                isSelected(b.bet_type, '') ? 'ring-2 ring-amber-300 shadow-[0_0_14px_rgba(245,225,164,0.75)]' : ''
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
