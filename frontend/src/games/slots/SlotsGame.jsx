import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Sparkles } from 'lucide-react';
import { GoldButton, fmtCoins } from '../../components/UI';
import { ChipSelector } from '../shared/CasinoChips';
import { GameActionPanel, ResultAnimation } from '../shared/GameChrome';
import { soundController } from '../shared/SoundController';
import SlotReel, { SLOT_SYMBOLS } from './SlotReel';

export default function SlotsGame({ stake, onStakeChange, balance, game, onPlay, playing, lastResult }) {
  const [autoSpin, setAutoSpin] = useState(false);
  const autoTimer = useRef(null);
  const reels = lastResult?.result_payload?.reels || ['crown', 'diamond', 'seven'];
  const isWin = lastResult?.outcome === 'win' || lastResult?.outcome === 'push';

  useEffect(() => {
    if (lastResult?.session_id) {
      if (lastResult.outcome === 'win') soundController.win();
      else if (lastResult.outcome === 'loss') soundController.loss();
    }
  }, [lastResult?.session_id]);

  useEffect(() => {
    if (!autoSpin) {
      if (autoTimer.current) clearTimeout(autoTimer.current);
      return;
    }
    if (typeof balance === 'number' && stake > balance) {
      setAutoSpin(false);
      return;
    }
    if (!playing) {
      autoTimer.current = setTimeout(() => {
        soundController.spin();
        onPlay({});
      }, 1100);
    }
    return () => {
      if (autoTimer.current) clearTimeout(autoTimer.current);
    };
  }, [autoSpin, playing, lastResult?.session_id, balance, stake]);

  const handleManualSpin = () => {
    soundController.spin();
    onPlay({});
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-4">
        {/* Main Gold Cabinet */}
        <div className="casino-table-rail relative overflow-hidden rounded-3xl bg-[radial-gradient(ellipse_at_top,#231a0d_0%,#0b0d0c_55%,#040505_100%)] p-5 sm:p-8 lg:col-span-3">
          <div className="mb-5 flex items-center justify-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <span className="font-display text-sm tracking-[0.28em] gold-gradient-text sm:text-base">
              ROYAL GOLD JACKPOT REELS
            </span>
            <Sparkles className="h-4 w-4 text-amber-400" />
          </div>

          <div className="relative mx-auto flex max-w-2xl items-center justify-center rounded-2xl border-2 border-amber-500/45 bg-black/75 p-4 shadow-[inset_0_0_40px_rgba(0,0,0,0.9)] sm:p-6">
            {/* Payline marker */}
            <div className="pointer-events-none absolute inset-x-2 top-1/2 h-[2px] -translate-y-1/2 bg-gradient-to-r from-transparent via-amber-400/50 to-transparent" />
            <div className="relative z-10 flex items-center justify-center gap-3 sm:gap-5">
              {reels.map((sym, idx) => (
                <SlotReel
                  key={idx}
                  symbol={sym}
                  spinning={playing}
                  winning={isWin && !playing}
                  delay={idx * 0.1}
                  spinKey={lastResult?.session_id || 'init'}
                />
              ))}
            </div>
          </div>

          <div className="mt-5 flex min-h-[2.5rem] flex-col items-center justify-center gap-1 text-center">
            {lastResult ? (
              <>
                <ResultAnimation result={lastResult} />
                <p className="text-xs text-amber-200/80">{lastResult.result_payload?.winning_line}</p>
              </>
            ) : (
              <p className="text-xs text-zinc-400">
                Select virtual chips and press Spin • Theoretical RTP {game?.probability?.rtp_percentage || 96}%
              </p>
            )}
          </div>
        </div>

        {/* Compact Paytable Panel */}
        <div className="rounded-2xl border border-amber-500/25 bg-[#080b0a]/90 p-4">
          <h3 className="mb-3 font-display text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
            Paytable (3 Match)
          </h3>
          <div className="space-y-2">
            {Object.entries(SLOT_SYMBOLS).map(([key, info]) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-xl border border-zinc-800/90 bg-black/45 px-3 py-2 text-xs"
              >
                <span className="flex items-center gap-2 text-zinc-200">
                  <span className="text-lg">{info.emoji}</span>
                  {info.label}
                </span>
                <span className="font-display font-bold text-amber-300">{info.mult}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[10px] text-zinc-500">
            Pairs of Crown/Diamond/7 pay 1.8×; Bar/Bell pay 1.2×; Cherry pair pushes 1.0×.
          </p>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <GameActionPanel className="flex flex-col items-center justify-between gap-4 lg:flex-row">
        <ChipSelector
          value={stake}
          onChange={onStakeChange}
          balance={balance}
          minCoins={game?.min_coins || 10}
          maxCoins={game?.max_coins || 2000}
        />
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => setAutoSpin((a) => !a)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
              autoSpin
                ? 'border-rose-400 bg-rose-950/70 text-rose-200'
                : 'border-amber-500/35 bg-black/50 text-amber-200 hover:border-amber-400'
            }`}
          >
            {autoSpin ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {autoSpin ? 'Stop Auto-Spin' : 'Demo Auto-Spin'}
          </button>
          <GoldButton
            onClick={handleManualSpin}
            loading={playing}
            disabled={typeof balance === 'number' && stake > balance}
            className="min-w-[180px] py-3 text-sm"
          >
            SPIN ({fmtCoins(stake)})
          </GoldButton>
        </div>
      </GameActionPanel>
    </div>
  );
}
