import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Rocket } from 'lucide-react';
import { GoldButton, fmtCoins } from '../../components/UI';
import { ChipSelector } from '../shared/CasinoChips';
import { GameActionPanel, ResultAnimation } from '../shared/GameChrome';
import { soundController } from '../shared/SoundController';

export default function CrashGame({ stake, onStakeChange, balance, game, onPlay, playing, lastResult }) {
  const [targetMultiplier, setTargetMultiplier] = useState(2.0);
  const [history, setHistory] = useState([]);

  const res = lastResult?.result_payload;
  const crashPoint = res?.crash_point;
  const isWin = lastResult?.outcome === 'win';
  const isLoss = lastResult?.outcome === 'loss';

  useEffect(() => {
    if (lastResult?.session_id && crashPoint !== undefined) {
      setHistory((prev) => [{ mult: crashPoint, outcome: lastResult.outcome, id: lastResult.session_id }, ...prev].slice(0, 10));
      if (lastResult.outcome === 'win') soundController.win();
      else soundController.loss();
    }
  }, [lastResult?.session_id]);

  // SVG curve geometry proportional to crash result
  const clampedProgress = playing ? 0.72 : crashPoint ? Math.min(1, Math.max(0.18, Math.log10(crashPoint + 0.5) / 1.4)) : 0.45;
  const endX = 50 + clampedProgress * 490;
  const endY = 230 - clampedProgress * 185;
  const strokeColor = isLoss ? '#fb7185' : isWin ? '#34d399' : '#e2bc52';

  const handleLaunch = () => {
    soundController.spin();
    onPlay({ target_multiplier: targetMultiplier });
  };

  return (
    <div className="space-y-4">
      <div className="casino-table-rail overflow-hidden rounded-3xl bg-[radial-gradient(ellipse_at_top,#10242d_0%,#081312_55%,#040608_100%)] p-5 sm:p-6">
        {/* Previous Demo Results Strip */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-amber-300/80">
            Non-Monetary Crash Simulation • Server CSPRNG
          </span>
          <div className="flex flex-wrap gap-1.5">
            {history.map((h) => (
              <span
                key={h.id}
                className={`rounded-full border px-2 py-0.5 font-mono text-[11px] font-bold ${
                  h.outcome === 'win'
                    ? 'border-emerald-400/50 bg-emerald-950/70 text-emerald-300'
                    : 'border-rose-400/40 bg-rose-950/60 text-rose-300'
                }`}
              >
                {h.mult.toFixed(2)}x
              </span>
            ))}
          </div>
        </div>

        {/* Animated Rising Graph Canvas */}
        <div className="relative flex h-72 items-center justify-center overflow-hidden rounded-2xl border border-amber-500/25 bg-[#05090b]/90 sm:h-80">
          <svg viewBox="0 0 600 260" className="h-full w-full" preserveAspectRatio="none">
            {/* Subtle Grid */}
            {[50, 100, 150, 200].map((y) => (
              <line key={y} x1="40" y1={y} x2="580" y2={y} stroke="#1f2937" strokeDasharray="4 6" strokeWidth="1" />
            ))}
            {[150, 270, 390, 510].map((x) => (
              <line key={x} x1={x} y1="20" x2={x} y2="240" stroke="#1f2937" strokeDasharray="4 6" strokeWidth="1" />
            ))}

            {/* Filled Area */}
            <motion.path
              key={`area-${lastResult?.session_id || 'init'}-${playing}`}
              d={`M 50 230 Q ${(50 + endX) / 2} 225, ${endX} ${endY} L ${endX} 230 Z`}
              fill={strokeColor}
              fillOpacity={0.14}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45 }}
            />

            {/* Rising Curve */}
            <motion.path
              key={`line-${lastResult?.session_id || 'init'}-${playing}`}
              d={`M 50 230 Q ${(50 + endX) / 2} 225, ${endX} ${endY}`}
              fill="none"
              stroke={strokeColor}
              strokeWidth="4.5"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: playing ? 0.8 : 0.55, ease: 'easeOut' }}
            />

            {/* Endpoint glow dot */}
            <circle cx={endX} cy={endY} r="7" fill={strokeColor} />
          </svg>

          {/* Center Multiplier Overlay */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2">
            <motion.div
              animate={playing ? { y: [0, -8, 0] } : { y: 0 }}
              transition={playing ? { repeat: Infinity, duration: 0.6 } : undefined}
              className="flex items-center gap-2"
            >
              <Rocket className={`h-8 w-8 sm:h-10 sm:w-10 ${isLoss ? 'text-rose-400' : isWin ? 'text-emerald-400' : 'text-amber-300'}`} />
            </motion.div>
            <motion.div
              key={lastResult?.session_id || 'crash-init'}
              initial={{ scale: 0.8, opacity: 0.5 }}
              animate={{ scale: 1, opacity: 1 }}
              className={`font-display text-5xl font-bold sm:text-6xl ${
                isLoss ? 'text-rose-400' : isWin ? 'text-emerald-400' : 'gold-gradient-text'
              }`}
            >
              {crashPoint !== undefined ? `${crashPoint.toFixed(2)}x` : `${targetMultiplier.toFixed(2)}x`}
            </motion.div>
            <ResultAnimation result={lastResult} />
          </div>
        </div>

        {/* Target Multiplier Slider */}
        <div className="mx-auto mt-5 max-w-lg space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-300">
            <span>Auto-Cashout Target</span>
            <span className="font-display text-sm font-bold text-amber-300">{targetMultiplier.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min={1.1}
            max={25}
            step={0.1}
            value={targetMultiplier}
            onChange={(e) => setTargetMultiplier(Number(e.target.value))}
            className="w-full accent-amber-400"
          />
          <div className="flex justify-between gap-2">
            {[1.5, 2.0, 3.0, 5.0, 10.0].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setTargetMultiplier(v)}
                className={`flex-1 rounded-lg border py-1 text-xs font-medium transition ${
                  targetMultiplier === v
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-zinc-800 bg-black/45 text-zinc-400 hover:border-amber-500/40'
                }`}
              >
                {v}x
              </button>
            ))}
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
          onClick={handleLaunch}
          loading={playing}
          disabled={typeof balance === 'number' && stake > balance}
          className="min-w-[210px] py-3 text-sm"
        >
          Start Simulation ({fmtCoins(stake)})
        </GoldButton>
      </GameActionPanel>
    </div>
  );
}
