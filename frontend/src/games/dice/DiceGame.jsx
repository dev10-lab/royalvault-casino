import React, { useEffect, useState } from 'react';
import { GoldButton, fmtCoins } from '../../components/UI';
import { ChipSelector } from '../shared/CasinoChips';
import { GameActionPanel, ResultAnimation } from '../shared/GameChrome';
import { soundController } from '../shared/SoundController';
import DiceComponent from './DiceComponent';

export default function DiceGame({ stake, onStakeChange, balance, game, onPlay, playing, lastResult }) {
  const [target, setTarget] = useState(50);
  const [direction, setDirection] = useState('under');
  const [recentRolls, setRecentRolls] = useState([]);

  const winChance = direction === 'under' ? target : 100 - target;
  const estMult = ((100 / Math.max(winChance, 1)) * 0.98).toFixed(2);
  const roll = lastResult?.result_payload?.roll;

  useEffect(() => {
    if (lastResult?.session_id && roll !== undefined) {
      setRecentRolls((prev) => [{ roll, outcome: lastResult.outcome, id: lastResult.session_id }, ...prev].slice(0, 10));
      if (lastResult.outcome === 'win') soundController.win();
      else soundController.loss();
    }
  }, [lastResult?.session_id]);

  const handleRoll = () => {
    soundController.dice();
    onPlay({ direction, target });
  };

  return (
    <div className="space-y-4">
      <div className="casino-table-rail rounded-3xl bg-[radial-gradient(ellipse_at_top,#124a35_0%,#082319_58%,#04110c_100%)] p-5 sm:p-8">
        {/* Recent Rolls Strip */}
        <div className="mb-6 flex flex-wrap items-center justify-center gap-1.5">
          {recentRolls.length === 0 ? (
            <span className="text-[11px] uppercase tracking-[0.2em] text-zinc-400">
              Adjust your target threshold below and roll the golden dice
            </span>
          ) : (
            recentRolls.map((r) => (
              <span
                key={r.id}
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                  r.outcome === 'win'
                    ? 'border-emerald-400/50 bg-emerald-950/70 text-emerald-300'
                    : 'border-rose-400/40 bg-rose-950/60 text-rose-300'
                }`}
              >
                {r.roll.toFixed(2)}
              </span>
            ))
          )}
        </div>

        <div className="flex flex-col items-center gap-5">
          <DiceComponent value={roll !== undefined ? roll : target} rolling={playing} outcome={lastResult?.outcome} />
          <div className="min-h-[2rem]">
            <ResultAnimation result={lastResult} />
          </div>
        </div>

        {/* Visual Probability Bar */}
        <div className="mx-auto mt-6 max-w-xl space-y-4">
          <div className="flex justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setDirection('under')}
              className={`rounded-xl border px-5 py-2 text-xs font-semibold transition ${
                direction === 'under'
                  ? 'border-amber-300 bg-amber-500/20 text-amber-100 shadow-gold'
                  : 'border-zinc-700 bg-black/45 text-zinc-400'
              }`}
            >
              Roll Under {target}
            </button>
            <button
              type="button"
              onClick={() => setDirection('over')}
              className={`rounded-xl border px-5 py-2 text-xs font-semibold transition ${
                direction === 'over'
                  ? 'border-amber-300 bg-amber-500/20 text-amber-100 shadow-gold'
                  : 'border-zinc-700 bg-black/45 text-zinc-400'
              }`}
            >
              Roll Over {target}
            </button>
          </div>

          <div className="relative h-5 overflow-hidden rounded-full border border-amber-500/35 bg-rose-950/80">
            <div
              className="absolute inset-y-0 bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-150"
              style={
                direction === 'under'
                  ? { left: 0, width: `${target}%` }
                  : { left: `${target}%`, width: `${100 - target}%` }
              }
            />
            {roll !== undefined && (
              <div
                className="absolute inset-y-0 w-1 bg-amber-200 shadow-[0_0_10px_#fff]"
                style={{ left: `${Math.min(99, Math.max(0, roll))}%` }}
              />
            )}
          </div>

          <input
            type="range"
            min={5}
            max={95}
            value={target}
            onChange={(e) => setTarget(Number(e.target.value))}
            className="w-full accent-amber-400"
          />

          <div className="grid grid-cols-3 gap-3 text-center text-xs">
            <div className="rounded-xl border border-amber-500/25 bg-black/45 p-3">
              <p className="text-[10px] uppercase text-zinc-400">Target</p>
              <p className="mt-0.5 font-display text-lg font-bold text-amber-200">{target}</p>
            </div>
            <div className="rounded-xl border border-emerald-500/25 bg-black/45 p-3">
              <p className="text-[10px] uppercase text-zinc-400">Win Chance</p>
              <p className="mt-0.5 font-display text-lg font-bold text-emerald-300">{winChance}%</p>
            </div>
            <div className="rounded-xl border border-amber-500/25 bg-black/45 p-3">
              <p className="text-[10px] uppercase text-zinc-400">Payout (98% RTP)</p>
              <p className="mt-0.5 font-display text-lg font-bold text-amber-300">{estMult}x</p>
            </div>
          </div>
        </div>
      </div>

      <GameActionPanel className="flex flex-col items-center justify-between gap-4 lg:flex-row">
        <ChipSelector
          value={stake}
          onChange={onStakeChange}
          balance={balance}
          minCoins={game?.min_coins || 10}
          maxCoins={game?.max_coins || 5000}
        />
        <GoldButton
          onClick={handleRoll}
          loading={playing}
          disabled={typeof balance === 'number' && stake > balance}
          className="min-w-[200px] py-3 text-sm"
        >
          Roll Dice ({fmtCoins(stake)})
        </GoldButton>
      </GameActionPanel>
    </div>
  );
}
