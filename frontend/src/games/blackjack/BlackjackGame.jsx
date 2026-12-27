import React, { useEffect, useState } from 'react';
import { GoldButton, fmtCoins } from '../../components/UI';
import { ChipSelector } from '../shared/CasinoChips';
import { CardDeck, DealerArea, PlayerArea, PlayingCard } from '../shared/PlayingCard';
import { GameActionPanel, ResultAnimation } from '../shared/GameChrome';
import { soundController } from '../shared/SoundController';

export default function BlackjackGame({ stake, onStakeChange, balance, game, onPlay, playing, lastResult }) {
  const [standAt, setStandAt] = useState(17);
  const res = lastResult?.result_payload;

  useEffect(() => {
    if (lastResult?.session_id) {
      soundController.card();
      if (lastResult.outcome === 'win') soundController.win();
      else if (lastResult.outcome === 'loss') soundController.loss();
    }
  }, [lastResult?.session_id]);

  const handleDeal = (customStand = standAt, customStakeOverride) => {
    soundController.card();
    if (customStakeOverride && onStakeChange) onStakeChange(customStakeOverride);
    onPlay({ stand_at: customStand });
  };

  return (
    <div className="space-y-4">
      <div className="casino-table-rail relative overflow-hidden rounded-[2rem] bg-[radial-gradient(ellipse_at_center,#115238_0%,#08291c_62%,#04120d_100%)] p-5 sm:p-8">
        {/* Decorative Felt Arc Text */}
        <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center opacity-20">
          <p className="font-display text-lg tracking-[0.35em] text-amber-300 sm:text-2xl">
            BLACKJACK PAYS 2.5×
          </p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.25em] text-amber-100">
            Dealer Stands on 17 • Virtual Social Coins Only
          </p>
        </div>

        {/* Shoe Visual */}
        <div className="absolute right-6 top-6">
          <CardDeck label="6-Deck Shoe" />
        </div>

        <div className="relative z-10 flex min-h-[380px] flex-col items-center justify-between gap-8">
          {/* Dealer Section */}
          <DealerArea title="Dealer" score={res?.dealer_total}>
            {res?.dealer_hand ? (
              res.dealer_hand.map((card, i) => (
                <PlayingCard key={`${lastResult.session_id}-d-${i}`} card={card} delay={i * 0.08} />
              ))
            ) : (
              <>
                <PlayingCard faceDown />
                <PlayingCard faceDown delay={0.08} />
              </>
            )}
          </DealerArea>

          {/* Center Status & Result */}
          <div className="flex flex-col items-center gap-2 text-center">
            {lastResult ? (
              <>
                <ResultAnimation result={lastResult} />
                <p className="text-xs font-medium text-amber-100/90">{res?.summary}</p>
              </>
            ) : (
              <span className="rounded-full border border-amber-500/30 bg-black/45 px-4 py-1 text-xs text-amber-200/85">
                Choose your chips and click Deal to start a CSPRNG hand
              </span>
            )}
          </div>

          {/* Player Section */}
          <PlayerArea title="Your Hand" score={res?.player_total}>
            {res?.player_hand ? (
              res.player_hand.map((card, i) => (
                <PlayingCard key={`${lastResult.session_id}-p-${i}`} card={card} delay={i * 0.09} />
              ))
            ) : (
              <p className="text-xs text-emerald-100/60">Cards will be dealt from the server shoe.</p>
            )}
          </PlayerArea>
        </div>
      </div>

      {/* Bottom Action Panel */}
      <GameActionPanel className="flex flex-col items-center justify-between gap-4 lg:flex-row">
        <ChipSelector
          value={stake}
          onChange={onStakeChange}
          balance={balance}
          minCoins={game?.min_coins || 25}
          maxCoins={game?.max_coins || 5000}
        />

        <div className="flex flex-col items-center gap-2.5 sm:items-end">
          <div className="flex items-center gap-2 text-xs text-zinc-300">
            <span>Auto-Stand Strategy:</span>
            <input
              type="range"
              min={12}
              max={20}
              value={standAt}
              onChange={(e) => setStandAt(Number(e.target.value))}
              className="w-24 accent-amber-400"
            />
            <span className="w-6 font-display font-bold text-amber-300">{standAt}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={playing}
              onClick={() => handleDeal(Math.min(20, standAt + 1))}
              className="rounded-xl border border-emerald-500/40 bg-emerald-950/70 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-900 disabled:opacity-40"
            >
              Hit (+1)
            </button>
            <button
              type="button"
              disabled={playing}
              onClick={() => handleDeal(standAt)}
              className="rounded-xl border border-amber-500/40 bg-amber-950/60 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-900/60 disabled:opacity-40"
            >
              Stand
            </button>
            <button
              type="button"
              disabled={playing || (typeof balance === 'number' && stake * 2 > balance)}
              onClick={() => handleDeal(standAt, Math.min(game?.max_coins || 5000, stake * 2))}
              className="rounded-xl border border-sky-500/40 bg-sky-950/60 px-3.5 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-900/60 disabled:opacity-40"
            >
              Double
            </button>
            <GoldButton
              onClick={() => handleDeal(standAt)}
              loading={playing}
              disabled={typeof balance === 'number' && stake > balance}
              className="min-w-[155px] py-2.5 text-sm"
            >
              New Hand ({fmtCoins(stake)})
            </GoldButton>
          </div>
        </div>
      </GameActionPanel>
    </div>
  );
}
