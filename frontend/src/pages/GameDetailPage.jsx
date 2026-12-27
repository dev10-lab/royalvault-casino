import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { GlassCard, LoadingScreen } from '../components/UI';
import { GameHeader, GameHelpModal, GameHistoryPanel, GameLayout } from '../games/shared/GameChrome';

// Lazy-load each game module for lightweight free-tier performance
const GAME_COMPONENTS = {
  slots: lazy(() => import('../games/slots/SlotsGame')),
  roulette: lazy(() => import('../games/roulette/RouletteGame')),
  blackjack: lazy(() => import('../games/blackjack/BlackjackGame')),
  poker: lazy(() => import('../games/poker/PokerGame')),
  dice: lazy(() => import('../games/dice/DiceGame')),
  crash: lazy(() => import('../games/crash/CrashGame')),
};

export default function GameDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user, updateBalance } = useAuth();
  const [game, setGame] = useState(null);
  const [stake, setStake] = useState(100);
  const [loading, setLoading] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [error, setError] = useState('');
  const [helpOpen, setHelpOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyRefresh, setHistoryRefresh] = useState(0);

  useEffect(() => {
    setLoading(true);
    setLastResult(null);
    setError('');
    api
      .get(`/games/${slug}`)
      .then((r) => {
        setGame(r.data);
        setStake(r.data.default_coins || 100);
      })
      .catch(() => setGame(null))
      .finally(() => setLoading(false));
  }, [slug]);

  const handlePlay = async (clientInput) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setError('');
    setPlaying(true);
    try {
      const { data } = await api.post(`/games/${slug}/play`, {
        stake_coins: Number(stake),
        client_input: clientInput || {},
      });
      setLastResult(data);
      updateBalance(data.balance);
      setHistoryRefresh((k) => k + 1);
    } catch (err) {
      setError(getApiError(err, 'Unable to complete game round.'));
    } finally {
      setPlaying(false);
    }
  };

  if (loading) {
    return (
      <GameLayout>
        <LoadingScreen message="Entering luxury casino table..." />
      </GameLayout>
    );
  }

  if (!game) {
    return (
      <GameLayout>
        <div className="mx-auto flex min-h-screen max-w-md items-center justify-center p-4">
          <GlassCard className="w-full p-8 text-center">
            <p className="text-zinc-300">Game not found.</p>
            <Link to="/lobby" className="mt-3 inline-block text-sm text-amber-400 hover:underline">
              ← Back to Games
            </Link>
          </GlassCard>
        </div>
      </GameLayout>
    );
  }

  const GameComponent = GAME_COMPONENTS[slug];
  const layoutVariant = slug === 'slots' || slug === 'crash' ? 'obsidian' : 'felt';

  return (
    <GameLayout variant={layoutVariant}>
      <GameHeader
        title={game.name}
        category={game.category}
        versionNumber={game.probability?.version_number}
        balance={user?.balance}
        isAuthenticated={isAuthenticated}
        onOpenHelp={() => setHelpOpen(true)}
        onOpenHistory={() => setHistoryOpen(true)}
      />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-3 py-4 sm:px-6 sm:py-5">
        {error && (
          <div className="mb-3 rounded-xl border border-rose-500/40 bg-rose-950/70 px-4 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        {GameComponent ? (
          <Suspense fallback={<LoadingScreen message={`Loading ${game.name}...`} />}>
            <GameComponent
              stake={stake}
              onStakeChange={setStake}
              balance={user?.balance}
              game={game}
              onPlay={handlePlay}
              playing={playing}
              lastResult={lastResult}
            />
          </Suspense>
        ) : (
          <GlassCard className="p-8 text-center text-sm text-zinc-400">
            Game module "{slug}" is not yet available.
          </GlassCard>
        )}

        <p className="mt-3 text-center text-[10px] text-zinc-500">
          Free-to-play social gaming simulation • Virtual coins have no monetary value • Disclosed User Win Prob:{' '}
          {((game.probability?.user_win_probability || 0) * 100).toFixed(2)}% • RTP {game.probability?.rtp_percentage}%
        </p>
      </main>

      <GameHelpModal open={helpOpen} onClose={() => setHelpOpen(false)} game={game} lastResult={lastResult} />
      <GameHistoryPanel
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        gameSlug={slug}
        gameName={game.name}
        refreshKey={historyRefresh}
      />
    </GameLayout>
  );
}
