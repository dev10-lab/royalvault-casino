import React, { useEffect, useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { GoldButton, fmtCoins } from '../../components/UI';
import { ChipSelector } from '../shared/CasinoChips';
import { GameActionPanel, ResultAnimation } from '../shared/GameChrome';
import { soundController } from '../shared/SoundController';
import RouletteWheel, { getNumberColor } from './RouletteWheel';
import RouletteNumberGrid from './RouletteNumberGrid';

export default function RouletteGame({ stake, onStakeChange, balance, game, onPlay, playing, lastResult }) {
  const [selectionHistory, setSelectionHistory] = useState([
    { bet_type: 'red', label: 'RED (2x)' },
  ]);
  const [recentNumbers, setRecentNumbers] = useState([]);

  const selection = selectionHistory[selectionHistory.length - 1] || null;
  const winningNum = lastResult?.result_payload?.winning_number;
  const winningColor = lastResult?.result_payload?.color;

  useEffect(() => {
    if (lastResult?.session_id && winningNum !== undefined) {
      setRecentNumbers((prev) => [{ num: winningNum, color: winningColor, id: lastResult.session_id }, ...prev].slice(0, 12));
      if (lastResult.outcome === 'win') soundController.win();
      else soundController.loss();
    }
  }, [lastResult?.session_id]);

  const handleSelect = (bet) => {
    soundController.chip();
    setSelectionHistory((prev) => [...prev, bet]);
  };

  const handleUndo = () => {
    setSelectionHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  };

  const handleClear = () => {
    setSelectionHistory([]);
  };

  const handleSpin = () => {
    if (!selection) return;
    soundController.spin();
    const payload =
      selection.bet_value !== undefined
        ? { bet_type: selection.bet_type, bet_value: selection.bet_value }
        : { bet_type: selection.bet_type };
    onPlay(payload);
  };

  return (
    <div className="space-y-4">
      <div className="casino-table-rail rounded-3xl bg-[radial-gradient(ellipse_at_top,#104731_0%,#082218_55%,#04110c_100%)] p-4 sm:p-6">
        {/* Top Section: Wheel + Recent Numbers */}
        <div className="flex flex-col items-center gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col items-center">
            <RouletteWheel
              winningNumber={winningNum}
              winningColor={winningColor}
              spinning={playing}
              spinKey={lastResult?.session_id}
            />
            <div className="mt-3 min-h-[2rem]">
              <ResultAnimation result={lastResult} />
            </div>
          </div>

          <div className="w-full space-y-3 lg:w-72">
            <div className="rounded-2xl border border-amber-500/25 bg-black/45 p-3.5">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-300">
                Recent Winning Numbers
              </p>
              {recentNumbers.length === 0 ? (
                <p className="text-xs text-zinc-500">Spin the wheel to track recent results.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {recentNumbers.map((item) => {
                    const c = item.color || getNumberColor(item.num);
                    return (
                      <span
                        key={item.id}
                        className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold ${
                          c === 'green'
                            ? 'border-emerald-300 bg-emerald-700 text-white'
                            : c === 'red'
                            ? 'border-rose-300 bg-rose-700 text-white'
                            : 'border-zinc-500 bg-zinc-900 text-zinc-100'
                        }`}
                      >
                        {item.num}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-amber-500/25 bg-black/45 p-3.5 text-xs">
              <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-400">Active Selection</p>
              <p className="mt-1 font-display text-base font-bold text-amber-200">
                {selection ? selection.label : 'Pick a spot on the grid'}
              </p>
              <p className="mt-1 text-[11px] text-zinc-400">
                Disclosed RTP: <strong className="text-emerald-300">{game?.probability?.rtp_percentage || 97.3}%</strong> (Single-Zero European)
              </p>
            </div>
          </div>
        </div>

        {/* Middle Section: Full 0-36 Number Grid */}
        <div className="mt-5">
          <RouletteNumberGrid
            selection={selection}
            onSelect={handleSelect}
            lastWinningNumber={winningNum}
          />
        </div>
      </div>

      {/* Bottom Section: Chip Selector + Controls */}
      <GameActionPanel className="flex flex-col items-center justify-between gap-4 lg:flex-row">
        <ChipSelector
          value={stake}
          onChange={onStakeChange}
          balance={balance}
          minCoins={game?.min_coins || 10}
          maxCoins={game?.max_coins || 5000}
        />

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={selectionHistory.length <= 1}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-black/50 px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition hover:border-amber-400/50 disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Undo
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={!selection}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-black/50 px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition hover:border-rose-400/50 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear
          </button>
          <GoldButton
            onClick={handleSpin}
            loading={playing}
            disabled={!selection || (typeof balance === 'number' && stake > balance)}
            className="min-w-[180px] py-3 text-sm"
          >
            Demo Spin ({fmtCoins(stake)})
          </GoldButton>
        </div>
      </GameActionPanel>
    </div>
  );
}
