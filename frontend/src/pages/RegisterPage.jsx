import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Crown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiError } from '../services/api';
import { GlassCard, GoldButton } from '../components/UI';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirm_password: '',
    terms_accepted: false,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.terms_accepted) {
      setError('Please accept the Social Gaming Terms to continue.');
      return;
    }
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const data = await register(form);
      if (data.dev_verification_token) {
        sessionStorage.setItem('rv_dev_verify_token', data.dev_verification_token);
      }
      navigate('/verify-email');
    } catch (err) {
      setError(getApiError(err, 'Registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center">
      <GlassCard className="p-7 shadow-gold">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
            <Crown className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold gold-gradient-text">Join RoyalVault</h1>
          <p className="mt-1 text-xs text-zinc-400">Receive 10,000 free virtual coins instantly</p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Username</label>
            <input
              type="text"
              required
              minLength={3}
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="royal_player"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3.5 py-2.5 text-sm outline-none focus:border-amber-400"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3.5 py-2.5 text-sm outline-none focus:border-amber-400"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimum 8 characters"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3.5 py-2.5 text-sm outline-none focus:border-amber-400"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Confirm Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={form.confirm_password}
              onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
              placeholder="Repeat password"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3.5 py-2.5 text-sm outline-none focus:border-amber-400"
            />
          </div>
          <label className="flex items-start gap-2.5 pt-1 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={form.terms_accepted}
              onChange={(e) => setForm({ ...form, terms_accepted: e.target.checked })}
              className="mt-0.5 accent-amber-400"
            />
            <span>
              I accept the terms and understand all coins are virtual with <strong>no monetary value</strong>,
              no real-money gambling, and no withdrawals.
            </span>
          </label>
          <GoldButton type="submit" loading={loading} className="w-full py-3">
            Create Account & Claim Bonus
          </GoldButton>
        </form>

        <p className="mt-5 text-center text-xs text-zinc-400">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-amber-300 hover:underline">
            Sign in
          </Link>
        </p>
      </GlassCard>
    </div>
  );
}
