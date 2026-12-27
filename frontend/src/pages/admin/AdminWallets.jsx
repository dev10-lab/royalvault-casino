import React, { useEffect, useState } from 'react';
import api, { getApiError } from '../../services/api';
import { Badge, GlassCard, GoldButton, fmtCoins } from '../../components/UI';

export default function AdminWallets() {
  const [users, setUsers] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [form, setForm] = useState({ user_id: '', entry_type: 'credit', amount: 500, reason: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = () => {
    api.get('/admin/users?page_size=50').then((r) => {
      const list = r.data.items || [];
      setUsers(list);
      if (!form.user_id && list[0]) setForm((f) => ({ ...f, user_id: list[0].id }));
    }).catch(() => {});
    api.get('/admin/wallets/ledger?page_size=25').then((r) => setLedger(r.data.items || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdjust = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const { data } = await api.post('/admin/wallets/adjust', {
        ...form,
        amount: Number(form.amount),
      });
      setMsg(`${data.message} New balance: ${fmtCoins(data.new_balance)} VCOIN`);
      setForm({ ...form, reason: '' });
      load();
    } catch (error) {
      setErr(getApiError(error));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold gold-gradient-text">Virtual Wallet Management</h1>
      <GlassCard className="p-5">
        <h2 className="mb-3 font-display text-sm font-bold text-amber-200">Manual Virtual Coin Adjustment (Audited)</h2>
        {msg && <div className="mb-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-xs text-emerald-200">{msg}</div>}
        {err && <div className="mb-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200">{err}</div>}
        <form onSubmit={handleAdjust} className="grid gap-3 text-xs sm:grid-cols-5">
          <select
            value={form.user_id}
            onChange={(e) => setForm({ ...form, user_id: e.target.value })}
            className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2"
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.username} ({fmtCoins(u.balance)})</option>
            ))}
          </select>
          <select
            value={form.entry_type}
            onChange={(e) => setForm({ ...form, entry_type: e.target.value })}
            className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2"
          >
            <option value="credit">Credit (+)</option>
            <option value="debit">Debit (-)</option>
          </select>
          <input
            type="number"
            min={1}
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2"
          />
          <input
            required
            placeholder="Reason (logged in audit)"
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            className="rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2"
          />
          <GoldButton type="submit">Apply Adjustment</GoldButton>
        </form>
      </GlassCard>

      <GlassCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-obsidian-950 text-[11px] uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {ledger.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-2 text-zinc-400">{new Date(l.created_at).toLocaleString()}</td>
                  <td className="px-4 py-2 font-medium text-zinc-200">{l.username}</td>
                  <td className="px-4 py-2"><Badge tone={l.entry_type === 'credit' ? 'green' : 'zinc'}>{l.category}</Badge></td>
                  <td className="px-4 py-2 text-zinc-400">{l.description}</td>
                  <td className={`px-4 py-2 text-right font-semibold ${l.entry_type === 'credit' ? 'text-emerald-400' : 'text-rose-300'}`}>
                    {l.entry_type === 'credit' ? '+' : '-'}{fmtCoins(l.amount)}
                  </td>
                  <td className="px-4 py-2 text-right text-amber-200">{fmtCoins(l.balance_after)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}
