import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import api, { getApiError } from '../../services/api';
import { Badge, GlassCard, fmtCoins } from '../../components/UI';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => {
    const q = new URLSearchParams();
    if (search) q.set('search', search);
    if (statusFilter) q.set('status', statusFilter);
    api.get(`/admin/users?${q.toString()}`).then((r) => setUsers(r.data.items || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const toggleActive = async (u) => {
    try {
      await api.patch(`/admin/users/${u.id}/status`, { is_active: !u.is_active });
      setMsg(`Updated status for ${u.username}`);
      load();
    } catch (err) {
      setMsg(getApiError(err));
    }
  };

  const toggleSuspicious = async (u) => {
    try {
      await api.patch(`/admin/users/${u.id}/status`, { suspicious_flag: !u.suspicious_flag });
      load();
    } catch (err) {
      setMsg(getApiError(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-bold gold-gradient-text">User Management</h1>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load()}
              placeholder="Search username/email..."
              className="rounded-xl border border-zinc-700 bg-obsidian-900 py-2 pl-8 pr-3 text-xs outline-none focus:border-amber-400"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-zinc-700 bg-obsidian-900 px-3 py-2 text-xs"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Deactivated</option>
            <option value="suspicious">Suspicious Flag</option>
          </select>
        </div>
      </div>

      {msg && <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-200">{msg}</div>}

      <GlassCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-obsidian-950 text-[11px] uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Roles</th>
                <th className="px-4 py-3 text-right">Balance</th>
                <th className="px-4 py-3 text-right">Plays</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-obsidian-850/50">
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-zinc-100">{u.username}</div>
                    <div className="text-[11px] text-zinc-500">{u.email}</div>
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge tone="gold">{u.roles.join(', ')}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium text-amber-200">{fmtCoins(u.balance)}</td>
                  <td className="px-4 py-2.5 text-right text-zinc-400">{u.total_games_played}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex gap-1">
                      <Badge tone={u.is_active ? 'green' : 'red'}>{u.is_active ? 'Active' : 'Disabled'}</Badge>
                      {u.suspicious_flag && <Badge tone="red">Flagged</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-right space-x-2">
                    <button onClick={() => toggleActive(u)} className="text-amber-300 hover:underline">
                      {u.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button onClick={() => toggleSuspicious(u)} className="text-zinc-400 hover:text-rose-300">
                      {u.suspicious_flag ? 'Clear Flag' : 'Flag'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}
