import React, { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import api from '../services/api';
import { GlassCard, fmtCoins } from '../components/UI';

const PERIODS = [
  { key: 'all_time', label: 'All Time' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'weekly', label: 'Weekly' },
];

export default function LeaderboardPage() {
  const [period, setPeriod] = useState('all_time');
  const [entries, setEntries] = useState([]);

  useEffect(() => {
    api.get(`/leaderboard?period=${period}&limit=25`).then((r) => setEntries(r.data.entries || [])).catch(() => {});
  }, [period]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 font-display text-3xl font-bold gold-gradient-text">
            <Trophy className="h-7 w-7 text-amber-400" />
            Leaderboard
          </h1>
          <p className="mt-1 text-xs text-zinc-400">Virtual coin social rankings only — no monetary prizes.</p>
        </div>
        <div className="flex gap-2">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`rounded-full border px-4 py-1.5 text-xs font-medium ${
                period === p.key
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-zinc-800 bg-obsidian-900 text-zinc-400'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <GlassCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-obsidian-950/70 text-[11px] uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Player</th>
                <th className="px-4 py-3 text-right">Sessions</th>
                <th className="px-4 py-3 text-right">Wins</th>
                <th className="px-4 py-3 text-right">Win Rate</th>
                <th className="px-4 py-3 text-right">Net Virtual Coins</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
                    No players ranked for this period yet.
                  </td>
                </tr>
              ) : (
                entries.map((e) => (
                  <tr key={e.user_id} className="hover:bg-obsidian-850/50">
                    <td className="px-4 py-3 font-display text-sm font-bold text-amber-400">#{e.rank}</td>
                    <td className="px-4 py-3 font-medium text-zinc-100">{e.display_name}</td>
                    <td className="px-4 py-3 text-right text-zinc-400">{e.total_sessions}</td>
                    <td className="px-4 py-3 text-right text-zinc-300">{e.total_wins}</td>
                    <td className="px-4 py-3 text-right text-amber-300">{e.win_rate}%</td>
                    <td className={`px-4 py-3 text-right font-semibold ${e.net_profit_coins >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {e.net_profit_coins >= 0 ? '+' : ''}
                      {fmtCoins(e.net_profit_coins)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}
