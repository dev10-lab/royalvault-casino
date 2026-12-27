import React, { useEffect, useState } from 'react';
import api, { getApiError } from '../../services/api';
import { Badge, GlassCard, GoldButton, fmtCoins } from '../../components/UI';

export default function AdminGames() {
  const [games, setGames] = useState([]);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState('');

  const load = () => {
    api.get('/admin/games').then((r) => setGames(r.data.games || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const toggleActive = async (g) => {
    try {
      await api.put(`/admin/games/${g.id}`, { is_active: !g.is_active });
      setMsg(`${g.name} is now ${!g.is_active ? 'active' : 'deactivated'}.`);
      load();
    } catch (err) {
      setMsg(getApiError(err));
    }
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/admin/games/${editing.id}`, {
        min_coins: Number(editing.min_coins),
        max_coins: Number(editing.max_coins),
        default_coins: Number(editing.default_coins),
        rules_text: editing.rules_text,
      });
      setMsg(`Saved configuration for ${editing.name}`);
      setEditing(null);
      load();
    } catch (err) {
      setMsg(getApiError(err));
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-bold gold-gradient-text">Game Management & Configuration</h1>
      {msg && <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-200">{msg}</div>}

      <GlassCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-obsidian-950 text-[11px] uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">Game</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Limits (VCOIN)</th>
                <th className="px-4 py-3">Prob Ver</th>
                <th className="px-4 py-3 text-right">Sessions</th>
                <th className="px-4 py-3 text-right">Observed Win %</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {games.map((g) => (
                <tr key={g.id} className="hover:bg-obsidian-850/50">
                  <td className="px-4 py-2.5 font-medium text-amber-100">{g.name}</td>
                  <td className="px-4 py-2.5 text-zinc-400">{g.category}</td>
                  <td className="px-4 py-2.5 text-zinc-300">
                    {fmtCoins(g.min_coins)} – {fmtCoins(g.max_coins)}
                  </td>
                  <td className="px-4 py-2.5"><Badge tone="zinc">v{g.active_version}</Badge></td>
                  <td className="px-4 py-2.5 text-right text-zinc-300">{g.sessions_count}</td>
                  <td className="px-4 py-2.5 text-right text-emerald-400">{g.observed_win_rate}%</td>
                  <td className="px-4 py-2.5">
                    <Badge tone={g.is_active ? 'green' : 'red'}>{g.is_active ? 'Active' : 'Inactive'}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-right space-x-2">
                    <button onClick={() => setEditing({ ...g })} className="text-amber-300 hover:underline">
                      Configure
                    </button>
                    <button onClick={() => toggleActive(g)} className="text-zinc-400 hover:text-zinc-100">
                      {g.is_active ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {editing && (
        <GlassCard className="max-w-xl p-5">
          <h2 className="mb-3 font-display text-base font-bold text-amber-200">Configure {editing.name}</h2>
          <form onSubmit={saveEdit} className="space-y-3 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-zinc-400">Min Coins</label>
                <input
                  type="number"
                  value={editing.min_coins}
                  onChange={(e) => setEditing({ ...editing, min_coins: e.target.value })}
                  className="w-full rounded-lg border border-zinc-700 bg-obsidian-950 px-2.5 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block text-zinc-400">Default Coins</label>
                <input
                  type="number"
                  value={editing.default_coins}
                  onChange={(e) => setEditing({ ...editing, default_coins: e.target.value })}
                  className="w-full rounded-lg border border-zinc-700 bg-obsidian-950 px-2.5 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block text-zinc-400">Max Coins</label>
                <input
                  type="number"
                  value={editing.max_coins}
                  onChange={(e) => setEditing({ ...editing, max_coins: e.target.value })}
                  className="w-full rounded-lg border border-zinc-700 bg-obsidian-950 px-2.5 py-2"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-zinc-400">Rules Disclosure</label>
              <textarea
                rows={3}
                value={editing.rules_text}
                onChange={(e) => setEditing({ ...editing, rules_text: e.target.value })}
                className="w-full rounded-lg border border-zinc-700 bg-obsidian-950 px-2.5 py-2"
              />
            </div>
            <div className="flex gap-2">
              <GoldButton type="submit">Save Configuration</GoldButton>
              <button type="button" onClick={() => setEditing(null)} className="px-3 text-zinc-400">
                Cancel
              </button>
            </div>
          </form>
        </GlassCard>
      )}
    </div>
  );
}
