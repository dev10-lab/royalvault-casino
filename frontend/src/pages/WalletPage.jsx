import React, { useEffect, useState } from 'react';
import { CheckCircle2, Coins, Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import api from '../services/api';
import { Badge, GlassCard, GhostButton, StatCard, fmtCoins } from '../components/UI';

export default function WalletPage() {
  const [summary, setSummary] = useState(null);
  const [ledger, setLedger] = useState([]);
  const [reconciliation, setReconciliation] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [page, setPage] = useState(1);

  const load = async (p = 1) => {
    const [wRes, lRes, pRes] = await Promise.all([
      api.get('/wallet'),
      api.get(`/wallet/ledger?page=${p}&page_size=15`),
      api.get('/payments/status'),
    ]);
    setSummary(wRes.data);
    setLedger(lRes.data.items || []);
    setPaymentStatus(pRes.data);
  };

  useEffect(() => {
    load(page).catch(() => {});
  }, [page]);

  const handleReconcile = async () => {
    const { data } = await api.get('/wallet/reconcile');
    setReconciliation(data);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold gold-gradient-text">Virtual Wallet</h1>
          <p className="mt-1 text-xs text-zinc-400">
            Immutable virtual coin ledger • Zero monetary value • Non-redeemable
          </p>
        </div>
        <GhostButton onClick={handleReconcile}>
          <RefreshCw className="h-4 w-4" />
          Reconcile Ledger
        </GhostButton>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Current Balance" value={`${fmtCoins(summary?.balance)} VCOIN`} sub="Atomic virtual wallet" icon={Coins} />
        <StatCard label="Total Credited" value={`${fmtCoins(summary?.total_credited)}`} sub="Bonuses & payouts" />
        <StatCard label="Total Debited" value={`${fmtCoins(summary?.total_debited)}`} sub="Game stakes" />
      </div>

      {reconciliation && (
        <GlassCard className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className={`h-5 w-5 ${reconciliation.is_balanced ? 'text-emerald-400' : 'text-rose-400'}`} />
            <div className="text-xs">
              <p className="font-semibold text-zinc-100">
                {reconciliation.is_balanced ? 'Wallet & Ledger Perfectly Balanced' : 'Discrepancy Detected'}
              </p>
              <p className="text-zinc-400">
                Wallet: {fmtCoins(reconciliation.wallet_balance)} | Computed Ledger: {fmtCoins(reconciliation.ledger_computed_balance)}
              </p>
            </div>
          </div>
          <Badge tone={reconciliation.is_balanced ? 'green' : 'red'}>
            {reconciliation.is_balanced ? 'VERIFIED' : 'CHECK'}
          </Badge>
        </GlassCard>
      )}

      {/* Disabled Crypto & Payment Boundary Notice */}
      <GlassCard className="border-amber-500/25 bg-amber-500/5 p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2 text-amber-400">
            <Lock className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-amber-200">Crypto & Real-Money Payments Unavailable</h2>
              <Badge tone="zinc">DISABLED</Badge>
            </div>
            <p className="text-xs text-zinc-400">
              {paymentStatus?.message ||
                'Crypto deposits, withdrawals, real-money wagering, and monetary redemption are permanently disabled.'}
            </p>
          </div>
        </div>
      </GlassCard>

      {/* Immutable Ledger Table */}
      <GlassCard className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
          <h2 className="font-display text-base font-bold text-amber-200">Immutable Transaction Ledger</h2>
          <div className="flex items-center gap-1 text-[11px] text-zinc-500">
            <ShieldAlert className="h-3.5 w-3.5" /> Atomic & Idempotent
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-obsidian-950/70 text-[11px] uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {ledger.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                    No ledger transactions yet.
                  </td>
                </tr>
              ) : (
                ledger.map((e) => (
                  <tr key={e.id} className="hover:bg-obsidian-850/50">
                    <td className="px-4 py-2.5 text-zinc-400">{new Date(e.created_at).toLocaleString()}</td>
                    <td className="px-4 py-2.5">
                      <Badge tone={e.entry_type === 'credit' ? 'green' : 'zinc'}>{e.category}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-zinc-200">{e.description}</td>
                    <td className={`px-4 py-2.5 text-right font-semibold ${e.entry_type === 'credit' ? 'text-emerald-400' : 'text-rose-300'}`}>
                      {e.entry_type === 'credit' ? '+' : '-'}
                      {fmtCoins(e.amount)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium text-amber-200">{fmtCoins(e.balance_after)}</td>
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
          <GhostButton onClick={() => setPage((p) => p + 1)} disabled={ledger.length < 15}>
            Next
          </GhostButton>
        </div>
      </GlassCard>
    </div>
  );
}
