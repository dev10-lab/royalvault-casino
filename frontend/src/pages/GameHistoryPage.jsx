import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { Badge, GlassCard, GhostButton, fmtCoins } from '../components/UI';

export default function GameHistoryPage() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [filterSlug, setFilterSlug] = useState('');

  useEffect(() => {
    const q = new URLSearchParams({ page: String(page), page_size: '20' });
    if (filterSlug) q.set('game_slug', filterSlug);
    api.get(`/games/history/me?${q.toString()}`).then((r) => setItems(r.data.items || [])).catch(() => {});
  }, [page, filterSlug]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold gold-gradient-text">Game History</h1>
          <p className="mt-1 text-xs text-zinc-400">Every session preserves its original probability config version and CSPRNG hash.</p>
        </div>
        <select
          value={filterSlug}
          onChange={(e) => {
            setFilterSlug(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-zinc-700 bg-obsidian-900 px-3 py-2 text-xs text-zinc-200 outline-none"
        >
          <option value="">All Games</option>
          <option value="slots">Royal Gold Slots</option>
          <option value="roulette">Obsidian Roulette</option>
          <option value="blackjack">Velvet Blackjack</option>
          <option value="poker">Video Poker</option>
          <option value="dice">Golden Dice</option>
          <option value="crash">Goldline Crash</option>
        </select>
      </div>

      <GlassCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-obsidian-950/70 text-[11px] uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Game</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Outcome</th>
                <th className="px-4 py-3 text-right">Stake</th>
                <th className="px-4 py-3 text-right">Payout</th>
                <th className="px-4 py-3 text-right">Net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-zinc-500">
                    No game sessions recorded yet.
                  </td>
                </tr>
              ) : (
                items.map((row) => (
                  <tr key={row.session_id} className="hover:bg-obsidian-850/50">
                    <td className="px-4 py-2.5 text-zinc-400">{new Date(row.created_at).toLocaleString()}</td>
                    <td className="px-4 py-2.5 font-medium text-amber-100">{row.game_name}</td>
                    <td className="px-4 py-2.5 text-zinc-400">v{row.config_version_number}</td>
                    <td className="px-4 py-2.5">
                      <Badge tone={row.outcome === 'win' ? 'green' : row.outcome === 'push' ? 'gold' : 'red'}>
                        {row.outcome} ({row.multiplier}x)
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-right text-zinc-300">{fmtCoins(row.stake_coins)}</td>
                    <td className="px-4 py-2.5 text-right text-amber-300">{fmtCoins(row.payout_coins)}</td>
                    <td className={`px-4 py-2.5 text-right font-semibold ${row.net_coins >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {row.net_coins >= 0 ? '+' : ''}
                      {fmtCoins(row.net_coins)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-zinc-800 px-4 py-2.5">
          <GhostButton onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
            Prev
          </GhostButton>
          <span className="text-xs text-zinc-400">Page {page}</span>
          <GhostButton onClick={() => setPage((p) => p + 1)} disabled={items.length < 20}>
            Next
          </GhostButton>
        </div>
      </GlassCard>
    </div>
  );
}
