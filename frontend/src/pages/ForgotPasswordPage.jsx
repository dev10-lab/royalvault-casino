import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiError } from '../services/api';
import { GlassCard, GoldButton } from '../components/UI';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState('request');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const requestReset = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setMessage(data.message);
      if (data.dev_reset_token) setToken(data.dev_reset_token);
      setStep('reset');
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const submitReset = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        token,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setMessage(data.message);
      setStep('done');
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center">
      <GlassCard className="p-7">
        <h1 className="font-display text-2xl font-bold gold-gradient-text">Reset Password</h1>
        <p className="mt-1 text-xs text-zinc-400">Recover access to your RoyalVault account</p>

        {error && <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">{error}</div>}
        {message && <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">{message}</div>}

        {step === 'request' && (
          <form onSubmit={requestReset} className="mt-5 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your registered email"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3.5 py-2.5 text-sm outline-none focus:border-amber-400"
            />
            <GoldButton type="submit" loading={loading} className="w-full">
              Generate Reset Token
            </GoldButton>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={submitReset} className="mt-5 space-y-3">
            <input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste reset token"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3.5 py-2.5 text-sm outline-none focus:border-amber-400"
            />
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3.5 py-2.5 text-sm outline-none focus:border-amber-400"
            />
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian-950 px-3.5 py-2.5 text-sm outline-none focus:border-amber-400"
            />
            <GoldButton type="submit" loading={loading} className="w-full">
              Confirm New Password
            </GoldButton>
          </form>
        )}

        <div className="mt-5 text-center text-xs">
          <Link to="/login" className="text-amber-300 hover:underline">
            ← Back to Sign In
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
