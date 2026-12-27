import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiError } from '../services/api';
import { Badge, GlassCard, GoldButton, StatCard, fmtCoins } from '../components/UI';

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ display_name: '', bio: '', country: '', favorite_game: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/users/profile').then((r) => {
      setProfile(r.data);
      setForm({
        display_name: r.data.display_name || '',
        bio: r.data.bio || '',
        country: r.data.country || '',
        favorite_game: r.data.favorite_game || '',
      });
    }).catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    setSaving(true);
    try {
      await api.put('/users/profile', form);
      setMsg('Profile updated successfully.');
    } catch (error) {
      setErr(getApiError(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold gold-gradient-text">User Profile</h1>
          <p className="mt-1 text-xs text-zinc-400">
            @{profile?.username} • {profile?.email}{' '}
            {profile?.is_email_verified ? (
              <Badge tone="green" className="ml-1">Verified</Badge>
            ) : (
              <Link to="/verify-email" className="ml-1 text-amber-300 underline">Verify Email</Link>
            )}
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Virtual Balance" value={fmtCoins(profile?.balance)} />
        <StatCard label="Games Played" value={profile?.total_games_played || 0} />
        <StatCard label="Total Wins" value={profile?.total_wins || 0} />
        <StatCard label="Win Rate" value={`${profile?.win_rate || 0}%`} />
      </div>

      <GlassCard className="max-w-2xl p-6">
        <h2 className="mb-4 font-display text-lg font-bold text-amber-200">Edit Profile Details</h2>
        {msg && <div className="mb-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">{msg}</div>}
        {err && <div className="mb-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">{err}</div>}
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-zinc-300">Display Name</label>
              <input
                value={form.display_name}
                onChange={(e) => setForm({ ...form, display_name: e.target.value })}
                className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-sm outline-none focus:border-amber-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-300">Country</label>
              <input
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-sm outline-none focus:border-amber-400"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-300">Favorite Game</label>
            <select
              value={form.favorite_game}
              onChange={(e) => setForm({ ...form, favorite_game: e.target.value })}
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-sm outline-none focus:border-amber-400"
            >
              <option value="">Select favorite</option>
              <option value="slots">Royal Gold Slots</option>
              <option value="roulette">Obsidian Roulette</option>
              <option value="blackjack">Velvet Blackjack</option>
              <option value="poker">Video Poker</option>
              <option value="dice">Golden Dice</option>
              <option value="crash">Goldline Crash</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-300">Bio</label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3 py-2 text-sm outline-none focus:border-amber-400"
            />
          </div>
          <GoldButton type="submit" loading={saving}>Save Changes</GoldButton>
        </form>
      </GlassCard>
    </div>
  );
}
