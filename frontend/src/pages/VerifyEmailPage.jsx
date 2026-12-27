import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import api, { getApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { GlassCard, GhostButton, GoldButton } from '../components/UI';

export default function VerifyEmailPage() {
  const { user, refreshUser } = useAuth();
  const [token, setToken] = useState(sessionStorage.getItem('rv_dev_verify_token') || '');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/verify-email', { token });
      setStatus(data.message);
      sessionStorage.removeItem('rv_dev_verify_token');
      await refreshUser();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    try {
      const { data } = await api.post('/auth/resend-verification');
      setStatus(data.message);
      if (data.dev_verification_token) setToken(data.dev_verification_token);
    } catch (err) {
      setError(getApiError(err));
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center">
      <GlassCard className="p-7 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-300">
          <MailCheck className="h-6 w-6" />
        </div>
        <h1 className="font-display text-2xl font-bold gold-gradient-text">Email Verification</h1>
        <p className="mt-1 text-xs text-zinc-400">
          {user?.is_email_verified
            ? 'Your email address is already verified!'
            : 'Enter your verification token to verify your email address.'}
        </p>

        {error && <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">{error}</div>}
        {status && <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">{status}</div>}

        {!user?.is_email_verified && (
          <form onSubmit={handleVerify} className="mt-5 space-y-3 text-left">
            <input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Verification token"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3.5 py-2.5 text-sm outline-none focus:border-amber-400"
            />
            <GoldButton type="submit" loading={loading} className="w-full">
              Verify Email
            </GoldButton>
            {user && (
              <GhostButton type="button" onClick={handleResend} className="w-full">
                Generate New Token
              </GhostButton>
            )}
          </form>
        )}

        <div className="mt-5">
          <Link to="/lobby" className="text-xs font-medium text-amber-300 hover:underline">
            Continue to Game Lobby →
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
