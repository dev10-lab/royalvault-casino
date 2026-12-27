import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, AlertTriangle, Coins, Gamepad2, Users } from 'lucide-react';
import api from '../../services/api';
import { Badge, GlassCard, StatCard, fmtCoins } from '../../components/UI';

const COLORS = ['#10b981', '#f43f5e', '#d4af37'];

export default function AdminDashboard() {
  const [range, setRange] = useState('30d');
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get(`/analytics/overview?range=${range}`).then((r) => setData(r.data)).catch(() => {});
  }, [range]);

  const k = data?.kpis || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold gold-gradient-text">Analytics & Command Center</h1>
          <div className="mt-1 flex items-center gap-2 text-xs text-zinc-400">
            <span>Live database metrics</span>
            <Badge tone="green">{data?.data_source || 'real_database_metrics'}</Badge>
          </div>
        </div>
        <div className="flex gap-2">
          {[
            { k: 'today', label: 'Today' },
            { k: '7d', label: 'Last 7 Days' },
            { k: '30d', label: 'Last 30 Days' },
          ].map((opt) => (
            <button
              key={opt.k}
              onClick={() => setRange(opt.k)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                range === opt.k
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-zinc-800 bg-obsidian-900 text-zinc-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Registered Users" value={fmtCoins(k.total_users)} sub={`${k.active_users || 0} active`} icon={Users} />
        <StatCard label="Game Sessions" value={fmtCoins(k.total_sessions)} sub={`DAU: ${k.dau || 0} • MAU: ${k.mau || 0}`} icon={Activity} />
        <StatCard label="Coins Issued" value={fmtCoins(k.total_virtual_coins_issued)} sub={`Used: ${fmtCoins(k.total_virtual_coins_used)}`} icon={Coins} />
        <StatCard label="Security Alerts" value={k.security_alerts || 0} sub={`${k.active_games || 0}/${k.total_games || 0} games active`} icon={AlertTriangle} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <GlassCard className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <Gamepad2 className="h-4 w-4 text-amber-400" />
            <h2 className="font-display text-sm font-bold text-amber-200">Game-Wise Sessions</h2>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.game_activity || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252533" />
                <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} />
                <YAxis stroke="#9ca3af" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#13131a', borderColor: '#d4af37', fontSize: 12 }} />
                <Bar dataKey="sessions" fill="#d4af37" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="p-5">
          <h2 className="mb-4 font-display text-sm font-bold text-amber-200">Result Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.result_distribution || []}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={78}
                  paddingAngle={4}
                >
                  {(data?.result_distribution || []).map((_e, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#13131a', borderColor: '#d4af37', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Theoretical vs Observed Probabilities */}
      <GlassCard className="overflow-hidden">
        <div className="border-b border-zinc-800 px-5 py-3.5">
          <h2 className="font-display text-sm font-bold text-amber-200">
            Theoretical Disclosed Odds vs. Observed Actual Results
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-obsidian-950 text-[11px] uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">Game</th>
                <th className="px-4 py-3">Active Ver</th>
                <th className="px-4 py-3 text-right">Theoretical User Win %</th>
                <th className="px-4 py-3 text-right">Observed User Win %</th>
                <th className="px-4 py-3 text-right">Observed Sessions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {(data?.probability_comparison || []).map((row) => (
                <tr key={row.game_slug}>
                  <td className="px-4 py-2.5 font-medium text-zinc-100">{row.game_name}</td>
                  <td className="px-4 py-2.5"><Badge tone="zinc">v{row.config_version}</Badge></td>
                  <td className="px-4 py-2.5 text-right text-amber-300">{row.theoretical_user_win_prob}%</td>
                  <td className="px-4 py-2.5 text-right text-emerald-400">{row.observed_user_win_rate}%</td>
                  <td className="px-4 py-2.5 text-right text-zinc-400">{row.observed_sessions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}
