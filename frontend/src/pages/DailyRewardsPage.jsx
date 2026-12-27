import React, { useEffect, useState } from 'react';
import { Gift, Sparkles, Trophy } from 'lucide-react';
import api, { getApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Badge, GlassCard, GoldButton, fmtCoins } from '../components/UI';

export default function DailyRewardsPage() {
  const { updateBalance } = useAuth();
  const [status, setStatus] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [claiming, setClaiming] = useState(false);

  const load = () => {
    api.get('/rewards/daily/status').then((r) => setStatus(r.data)).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleClaim = async () => {
    setError('');
    setMessage('');
    setClaiming(true);
    try {
      const { data } = await api.post('/rewards/daily/claim');
      setMessage(data.message);
      updateBalance(data.new_balance);
      load();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold gold-gradient-text">Daily Rewards</h1>
        <p className="mt-1 text-xs text-zinc-400">Build your streak to collect more free virtual coins every day.</p>
      </div>

      {error && <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">{error}</div>}
      {message && <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">{message}</div>}

      <GlassCard className="flex flex-col items-center justify-between gap-6 p-7 sm:flex-row">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/15 text-amber-300 shadow-gold">
            <Gift className="h-8 w-8" />
          </div>
          <div>
            <Badge tone={status?.can_claim_today ? 'green' : 'zinc'}>
              {status?.can_claim_today ? 'Ready to Claim' : 'Already Claimed Today'}
            </Badge>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-amber-200">
              {fmtCoins(status?.next_reward_coins || 500)} Free VCOIN
            </h2>
            <p className="text-xs text-zinc-400">
              Current Streak: Day {status?.current_streak || 0} / {status?.max_streak_days || 7}
            </p>
          </div>
        </div>
        <GoldButton
          onClick={handleClaim}
          loading={claiming}
          disabled={!status?.can_claim_today}
          className="min-w-[200px] py-3"
        >
          <Sparkles className="h-4 w-4" />
          {status?.can_claim_today ? 'Claim Daily Bonus' : 'Come Back Tomorrow'}
        </GoldButton>
      </GlassCard>

      <div className="grid gap-4 md:grid-cols-2">
        <GlassCard className="p-5">
          <h3 className="mb-3 flex items-center gap-2 font-display text-base font-bold text-amber-200">
            <Trophy className="h-4 w-4 text-amber-400" />
            Platform Achievements
          </h3>
          <div className="space-y-2.5">
            {(status?.achievements || []).map((a) => (
              <div key={a.code} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-obsidian-950/70 p-3">
                <div>
                  <p className="text-xs font-semibold text-zinc-100">{a.title}</p>
                  <p className="text-[11px] text-zinc-400">{a.description}</p>
                </div>
                <Badge tone="gold">+{fmtCoins(a.reward_coins)}</Badge>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="p-5">
          <h3 className="mb-3 font-display text-base font-bold text-amber-200">Recent Claim History</h3>
          {(status?.history || []).length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500">No claims yet. Collect your first bonus above!</p>
          ) : (
            <div className="space-y-2">
              {status.history.map((h) => (
                <div key={h.claim_date} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-obsidian-950/70 px-3 py-2 text-xs">
                  <span className="text-zinc-300">{h.claim_date} (Day {h.streak_day})</span>
                  <span className="font-semibold text-emerald-400">+{fmtCoins(h.coins_awarded)} VCOIN</span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
