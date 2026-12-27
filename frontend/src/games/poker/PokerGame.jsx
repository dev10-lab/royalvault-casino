import React, { useEffect } from 'react';
import { GoldButton, fmtCoins } from '../../components/UI';
import { ChipSelector } from '../shared/CasinoChips';
import { PlayingCard } from '../shared/PlayingCard';
import { GameActionPanel, ResultAnimation } from '../shared/GameChrome';
import { soundController } from '../shared/SoundController';
import PokerTable from './PokerTable';

const PAYTABLE = [
  ['Royal Flush', '50x'],
  ['Straight Flush', '25x'],
  ['Four of a Kind', '15x'],
  ['Full House', '8x'],
  ['Flush', '6x'],
  ['Straight', '4x'],
  ['Three of a Kind', '3x'],
  ['Two Pair', '2x'],
  ['Jacks or Better', '1.5x'],
];

export default function PokerGame({ stake, onStakeChange, balance, game, onPlay, playing, lastResult }) {
  const hand = lastResult?.result_payload?.hand || [];

  useEffect(() => {
    if (lastResult?.session_id) {
      soundController.card();
      if (lastResult.outcome === 'win') soundController.win();
      else soundController.loss();
    }
  }, [lastResult?.session_id]);

  const handleDeal = () => {
    soundController.card();
    onPlay({});
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-4">
        <div className="lg:col-span-3">
          <PokerTable
            pot={lastResult ? lastResult.payout_coins || stake : stake}
            statusText={lastResult?.result_payload?.hand_rank || 'Jacks or Better • 5-Card Draw'}
          >
            <div className="flex min-h-[9rem] flex-wrap items-center justify-center gap-2.5 sm:gap-3.5">
              {hand.length > 0
                ? hand.map((card, idx) => (
                    <PlayingCard key={`${lastResult.session_id}-${idx}`} card={card} delay={idx * 0.07} />
                  ))
                : [0, 1, 2, 3, 4].map((i) => <PlayingCard key={i} faceDown delay={i * 0.05} />)}
            </div>

            <div className="min-h-[2rem]">
              {lastResult ? (
                <ResultAnimation result={lastResult} />
              ) : (
                <span className="text-xs text-emerald-100/70">
                  Single-player CSPRNG video poker table • Click Deal to draw 5 cards
                </span>
              )}
            </div>
          </PokerTable>
        </div>

        {/* Paytable Sidebar */}
        <div className="rounded-2xl border border-amber-500/25 bg-[#080b0a]/90 p-4">
          <h3 className="mb-3 font-display text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
            Hand Paytable
          </h3>
          <div className="space-y-1.5">
            {PAYTABLE.map(([name, mult]) => {
              const active = lastResult?.result_payload?.hand_rank === name;
              return (
                <div
                  key={name}
                  className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] ${
                    active
                      ? 'border-amber-300 bg-amber-500/20 text-amber-100'
                      : 'border-zinc-800/90 bg-black/40 text-zinc-300'
                  }`}
                >
                  <span>{name}</span>
                  <span className="font-display font-bold text-amber-300">{mult}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <GameActionPanel className="flex flex-col items-center justify-between gap-4 lg:flex-row">
        <ChipSelector
          value={stake}
          onChange={onStakeChange}
          balance={balance}
          minCoins={game?.min_coins || 25}
          maxCoins={game?.max_coins || 3000}
        />
        <GoldButton
          onClick={handleDeal}
          loading={playing}
          disabled={typeof balance === 'number' && stake > balance}
          className="min-w-[200px] py-3 text-sm"
        >
          Deal 5 Cards ({fmtCoins(stake)})
        </GoldButton>
      </GameActionPanel>
    </div>
  );
}
