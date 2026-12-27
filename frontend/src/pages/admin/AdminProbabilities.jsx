import React, { useEffect, useState } from 'react';
import api, { getApiError } from '../../services/api';
import { Badge, GlassCard, GoldButton } from '../../components/UI';

export default function AdminProbabilities() {
  const [games, setGames] = useState([]);
  const [versions, setVersions] = useState([]);
  const [form, setForm] = useState({
    game_id: '',
    game_mode: 'standard',
    user_win_probability: 0.45,
    system_win_probability: 0.55,
    draw_probability: 0.0,
    rtp_percentage: 96.0,
    change_reason: '',
  });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = () => {
    api.get('/admin/games').then((r) => {
      const list = r.data.games || [];
      setGames(list);
      if (!form.game_id && list[0]) setForm((f) => ({ ...f, game_id: list[0].id }));
    }).catch(() => {});
    api.get('/admin/probabilities').then((r) => setVersions(r.data.versions || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const { data } = await api.post('/admin/probabilities', {
        ...form,
        user_win_probability: Number(form.user_win_probability),
        system_win_probability: Number(form.system_win_probability),
        draw_probability: Number(form.draw_probability),
        rtp_percentage: Number(form.rtp_percentage),
      });
      setMsg(data.message);
      setForm({ ...form, change_reason: '' });
      load();
    } catch (error) {
      setErr(getApiError(error));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold gold-gradient-text">Probability Configuration</h1>
        <p className="mt-1 text-xs text-zinc-400">
          Every change creates a new immutable version. Existing game sessions keep their original disclosed configuration version.
        </p>
      </div>

      <GlassCard className="p-5">
        <h2 className="mb-3 font-display text-sm font-bold text-amber-200">Publish New Disclosed Version</h2>
        {msg && <div className="mb-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-xs text-emerald-200">{msg}</div>}
        {err && <div className="mb-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200">{err}</div>}
        <form onSubmit={handleSubmit} className="grid gap-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
          <select
            value={form.game_id}
            onChange={(e) => setForm({ ...form, game_id: e.target.value })}
            className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2"
          >
            {games.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
          <input
            type="number"
            step="0.001"
            value={form.user_win_probability}
            onChange={(e) => setForm({ ...form, user_win_probability: e.target.value })}
            placeholder="User Win (0-1)"
            className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2"
          />
          <input
            type="number"
            step="0.001"
            value={form.system_win_probability}
            onChange={(e) => setForm({ ...form, system_win_probability: e.target.value })}
            placeholder="System Win (0-1)"
            className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2"
          />
          <input
            type="number"
            step="0.1"
            value={form.rtp_percentage}
            onChange={(e) => setForm({ ...form, rtp_percentage: e.target.value })}
            placeholder="RTP %"
            className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2"
          />
          <input
            required
            value={form.change_reason}
            onChange={(e) => setForm({ ...form, change_reason: e.target.value })}
            placeholder="Reason for version"
            className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2"
          />
          <GoldButton type="submit">Publish Version</GoldButton>
        </form>
      </GlassCard>

      <GlassCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-obsidian-950 text-[11px] uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">Game</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Theoretical User</th>
                <th className="px-4 py-3 text-right">Observed User</th>
                <th className="px-4 py-3 text-right">RTP</th>
                <th className="px-4 py-3">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {versions.map((v) => (
                <tr key={v.id} className="hover:bg-obsidian-850/50">
                  <td className="px-4 py-2.5 font-medium text-amber-100">{v.game_name}</td>
                  <td className="px-4 py-2.5">v{v.version_number}</td>
                  <td className="px-4 py-2.5">
                    <Badge tone={v.status === 'active' ? 'green' : 'zinc'}>{v.status}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-right text-amber-300">
                    {(v.user_win_probability * 100).toFixed(2)}%
                  </td>
                  <td className="px-4 py-2.5 text-right text-emerald-400">
                    {v.observed_user_win_rate}% ({v.observed_sessions})
                  </td>
                  <td className="px-4 py-2.5 text-right text-zinc-300">{v.rtp_percentage}%</td>
                  <td className="px-4 py-2.5 text-zinc-400">{v.change_reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}
