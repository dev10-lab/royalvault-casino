import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import api from '../services/api';
import { Badge, GlassCard, LoadingScreen, fmtCoins } from '../components/UI';

const CATEGORIES = ['All', 'Slots', 'Table', 'Cards', 'Instant', 'Multiplier'];

export default function LobbyPage() {
  const [games, setGames] = useState([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = category !== 'All' ? `?category=${category}` : '';
    api
      .get(`/games${params}`)
      .then((r) => setGames(r.data.games || []))
      .finally(() => setLoading(false));
  }, [category]);

  const filtered = games.filter((g) => g.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold gold-gradient-text">Game Lobby</h1>
          <p className="mt-1 text-sm text-zinc-400">
            All games run server-side with disclosed theoretical odds and CSPRNG fairness.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search games..."
            className="w-full rounded-xl border border-zinc-800 bg-obsidian-900 py-2 pl-9 pr-3 text-sm outline-none focus:border-amber-400"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`rounded-full border px-4 py-1.5 text-xs font-medium transition ${
              category === cat
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-zinc-800 bg-obsidian-900 text-zinc-400 hover:border-amber-500/30'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingScreen message="Loading game lobby..." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((g) => (
            <Link key={g.id} to={`/games/${g.slug}`}>
              <GlassCard hover className="flex h-full flex-col overflow-hidden">
                <div className="relative h-44 bg-obsidian-900">
                  <img
                    src={g.thumbnail_url || `/games/${g.slug}.svg`}
                    alt={g.name}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute left-3 top-3">
                    <Badge tone="zinc">v{g.probability?.version_number}</Badge>
                  </div>
                  <div className="absolute right-3 top-3">
                    <Badge tone="gold">{g.category}</Badge>
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-display text-lg font-bold text-amber-100">{g.name}</h3>
                  <p className="mt-1.5 flex-1 text-xs text-zinc-400">{g.description}</p>
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-zinc-800 bg-obsidian-950/80 p-2.5 text-center text-[11px]">
                    <div>
                      <p className="text-zinc-500">User Win</p>
                      <p className="font-semibold text-emerald-400">
                        {((g.probability?.user_win_probability || 0) * 100).toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-zinc-500">RTP</p>
                      <p className="font-semibold text-amber-300">{g.probability?.rtp_percentage}%</p>
                    </div>
                    <div>
                      <p className="text-zinc-500">Max Mult</p>
                      <p className="font-semibold text-zinc-200">{g.max_payout_multiplier}x</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-zinc-500">
                      Limits: {fmtCoins(g.min_coins)}–{fmtCoins(g.max_coins)}
                    </span>
                    <span className="font-semibold text-amber-300">Play Now →</span>
                  </div>
                </div>
              </GlassCard>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
