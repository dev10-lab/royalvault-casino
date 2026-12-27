import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Crown, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api, { getApiError } from '../services/api';
import { GlassCard, GoldButton } from '../components/UI';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleStatus, setGoogleStatus] = useState({ enabled: false, message: '' });

  useEffect(() => {
    api.get('/auth/providers').then((r) => setGoogleStatus(r.data.google_oauth || {})).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login(identifier, password);
      const isAdmin = data.user?.roles?.some((r) => r === 'super_admin' || r === 'admin' || r === 'moderator');
      navigate(isAdmin ? '/admin' : '/');
    } catch (err) {
      setError(getApiError(err, 'Invalid username/email or password.'));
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
          <h1 className="font-display text-2xl font-bold gold-gradient-text">Welcome Back</h1>
          <p className="mt-1 text-xs text-zinc-400">Sign in to your RoyalVault social gaming account</p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Username or Email</label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Enter username or email"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-amber-400"
            />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-zinc-300">Password</label>
              <Link to="/forgot-password" className="text-xs text-amber-400 hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-amber-400"
            />
          </div>
          <GoldButton type="submit" loading={loading} className="w-full py-3">
            Sign In
          </GoldButton>
        </form>

        <div className="mt-4">
          <button
            disabled={!googleStatus.enabled}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-obsidian-900 py-2.5 text-xs text-zinc-500 cursor-not-allowed"
            title={googleStatus.message}
          >
            <Lock className="h-3.5 w-3.5" />
            Google Login (Disabled until configured)
          </button>
        </div>

        <p className="mt-6 text-center text-xs text-zinc-400">
          New to RoyalVault?{' '}
          <Link to="/register" className="font-semibold text-amber-300 hover:underline">
            Create free account
          </Link>
        </p>
      </GlassCard>
    </div>
  );
}
