import React, { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import api, { getApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Badge, GlassCard, GhostButton, GoldButton } from '../components/UI';

export default function SecuritySettingsPage() {
  const { logout } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadSessions = () => {
    api.get('/auth/sessions').then((r) => setSessions(r.data.sessions || [])).catch(() => {});
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const changePassword = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const { data } = await api.post('/users/change-password', pwForm);
      setMsg(data.message);
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (error) {
      setErr(getApiError(error));
    }
  };

  const revokeSession = async (id) => {
    await api.delete(`/auth/sessions/${id}`);
    loadSessions();
  };

  const revokeAll = async () => {
    await api.post('/auth/sessions/revoke-all');
    await logout();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-display text-3xl font-bold gold-gradient-text">
          <Shield className="h-7 w-7 text-amber-400" />
          Security Settings
        </h1>
        <p className="mt-1 text-xs text-zinc-400">Manage your password and active JWT refresh sessions.</p>
      </div>

      <GlassCard className="max-w-xl p-6">
        <h2 className="mb-4 font-display text-lg font-bold text-amber-200">Change Password</h2>
        {msg && <div className="mb-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">{msg}</div>}
        {err && <div className="mb-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">{err}</div>}
        <form onSubmit={changePassword} className="space-y-3">
          <input
            type="password"
            required
            placeholder="Current password"
            value={pwForm.current_password}
            onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
            className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3.5 py-2.5 text-sm outline-none focus:border-amber-400"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="New password (min 8 chars)"
            value={pwForm.new_password}
            onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
            className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3.5 py-2.5 text-sm outline-none focus:border-amber-400"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Confirm new password"
            value={pwForm.confirm_password}
            onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })}
            className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3.5 py-2.5 text-sm outline-none focus:border-amber-400"
          />
          <GoldButton type="submit">Update Password</GoldButton>
        </form>
      </GlassCard>

      <GlassCard className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-amber-200">Active Sessions</h2>
          <GhostButton onClick={revokeAll}>Revoke All Sessions</GhostButton>
        </div>
        <div className="space-y-2">
          {sessions.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-obsidian-950/70 px-4 py-3 text-xs">
              <div>
                <p className="font-medium text-zinc-200">{s.user_agent?.slice(0, 65) || 'Web Client'}</p>
                <p className="text-[11px] text-zinc-500">
                  IP: {s.ip_address || 'unknown'} • Created: {new Date(s.created_at).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={s.is_revoked ? 'red' : 'green'}>{s.is_revoked ? 'Revoked' : 'Active'}</Badge>
                {!s.is_revoked && (
                  <button onClick={() => revokeSession(s.id)} className="text-xs text-rose-400 hover:underline">
                    Revoke
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}
