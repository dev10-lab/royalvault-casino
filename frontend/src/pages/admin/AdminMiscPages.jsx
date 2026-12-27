import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { Badge, GlassCard, fmtCoins } from '../../components/UI';

export function AdminRewards() {
  const [achievements, setAchievements] = useState([]);
  useEffect(() => {
    api.get('/admin/rewards').then((r) => setAchievements(r.data.achievements || [])).catch(() => {});
  }, []);
  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-bold gold-gradient-text">Rewards Management</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {achievements.map((a) => (
          <GlassCard key={a.id} className="p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-amber-100">{a.title}</h3>
              <Badge tone="gold">+{fmtCoins(a.reward_coins)} VCOIN</Badge>
            </div>
            <p className="mt-1 text-xs text-zinc-400">{a.description}</p>
            <p className="mt-2 text-[11px] text-zinc-500">Code: {a.code} • Trigger: {a.criteria_type} &ge; {a.criteria_value}</p>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

export function AdminAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [rngLogs, setRngLogs] = useState([]);
  useEffect(() => {
    api.get('/admin/audit-logs').then((r) => setLogs(r.data.items || [])).catch(() => {});
    api.get('/admin/rng-audit-logs').then((r) => setRngLogs(r.data.items || [])).catch(() => {});
  }, []);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold gold-gradient-text">Audit Logs & RNG Fairness Ledger</h1>
      <GlassCard className="overflow-hidden">
        <div className="border-b border-zinc-800 px-5 py-3 text-sm font-semibold text-amber-200">Admin Actions</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-obsidian-950 text-[11px] uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Admin</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Target</th>
                <th className="px-4 py-2.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {logs.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-zinc-500">No admin audit logs recorded yet.</td></tr>
              ) : (
                logs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2 text-zinc-400">{new Date(l.created_at).toLocaleString()}</td>
                    <td className="px-4 py-2 text-zinc-200">{l.admin_username}</td>
                    <td className="px-4 py-2"><Badge tone="gold">{l.action}</Badge></td>
                    <td className="px-4 py-2 text-zinc-400">{l.target_type}</td>
                    <td className="px-4 py-2 font-mono text-[10px] text-zinc-400">{JSON.stringify(l.details)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <GlassCard className="overflow-hidden">
        <div className="border-b border-zinc-800 px-5 py-3 text-sm font-semibold text-emerald-300">CSPRNG Verification Logs</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-obsidian-950 text-[11px] uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-2.5">Time</th>
                <th className="px-4 py-2.5">Game</th>
                <th className="px-4 py-2.5">Method</th>
                <th className="px-4 py-2.5">Ver</th>
                <th className="px-4 py-2.5">Commitment Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {rngLogs.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-zinc-500">No game sessions played yet.</td></tr>
              ) : (
                rngLogs.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2 text-zinc-400">{new Date(r.created_at).toLocaleString()}</td>
                    <td className="px-4 py-2 text-amber-200">{r.game_slug}</td>
                    <td className="px-4 py-2 text-zinc-300">{r.rng_method}</td>
                    <td className="px-4 py-2">v{r.disclosed_config_version}</td>
                    <td className="px-4 py-2 font-mono text-[10px] text-zinc-400">{r.commitment_hash.slice(0, 32)}...</td>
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

export function AdminRoles() {
  const [roles, setRoles] = useState([]);
  useEffect(() => {
    api.get('/admin/roles').then((r) => setRoles(r.data.roles || [])).catch(() => {});
  }, []);
  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-bold gold-gradient-text">Roles & Permissions</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {roles.map((r) => (
          <GlassCard key={r.id} className="p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-amber-200">{r.display_name}</h3>
              <Badge tone="gold">{r.user_count} user(s)</Badge>
            </div>
            <p className="mt-1 text-xs text-zinc-400">{r.description}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(r.permissions || []).map((p) => (
                <Badge key={p} tone="zinc">{p}</Badge>
              ))}
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

export function AdminSettings() {
  const [settings, setSettings] = useState([]);
  useEffect(() => {
    api.get('/admin/settings').then((r) => setSettings(r.data.settings || [])).catch(() => {});
  }, []);
  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-bold gold-gradient-text">System Settings</h1>
      <div className="space-y-3">
        {settings.map((s) => (
          <GlassCard key={s.key} className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-xs font-semibold text-amber-300">{s.key}</p>
                <p className="text-[11px] text-zinc-400">{s.description}</p>
              </div>
              <Badge tone={s.is_public ? 'green' : 'zinc'}>{s.is_public ? 'Public' : 'Internal'}</Badge>
            </div>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-obsidian-950 p-2.5 text-[11px] text-zinc-300">
              {JSON.stringify(s.value, null, 2)}
            </pre>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
