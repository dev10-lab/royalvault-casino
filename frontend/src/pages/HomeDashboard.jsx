import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Coins, Crown, Gamepad2, Gift, ShieldCheck, Sparkles, Trophy, ArrowRight } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Badge, GlassCard, GoldButton, SocialDisclaimerBanner, StatCard, fmtCoins } from '../components/UI';

export default function HomeDashboard() {
  const { user, isAuthenticated } = useAuth();
  const [games, setGames] = useState([]);
  const [leaders, setLeaders] = useState([]);

  useEffect(() => {
    api.get('/games').then((r) => setGames(r.data.games || [])).catch(() => {});
    api.get('/leaderboard?limit=5').then((r) => setLeaders(r.data.entries || [])).catch(() => {});
  }, []);

  return (
    <div className="space-y-8">
      {/* Luxury Hero */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-br from-obsidian-850 via-obsidian-900 to-obsidian-950 p-6 shadow-gold sm:p-10"
      >
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="relative z-10 max-w-2xl space-y-4">
          <Badge tone="gold">
            <Sparkles className="h-3.5 w-3.5" />
            Luxury Social Gaming • Server-Authoritative CSPRNG
          </Badge>
          <h1 className="font-display text-3xl font-bold leading-tight sm:text-5xl">
            Experience <span className="gold-gradient-text">RoyalVault</span> Virtual Casino
          </h1>
          <p className="text-sm text-zinc-300 sm:text-base">
            Play 6 transparent, provably fair social casino simulations with free virtual coins.
            Every game discloses its versioned theoretical probabilities before you play.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link to="/lobby">
              <GoldButton>
                <Gamepad2 className="h-4 w-4" />
                Enter Game Lobby
              </GoldButton>
            </Link>
            {isAuthenticated ? (
              <Link
                to="/rewards"
                className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-obsidian-850/90 px-5 py-2.5 text-sm font-medium text-amber-200 hover:border-amber-400/60"
              >
                <Gift className="h-4 w-4" />
                Claim Daily Coins
              </Link>
            ) : (
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-obsidian-850/90 px-5 py-2.5 text-sm font-medium text-amber-200 hover:border-amber-400/60"
              >
                Get 10,000 Free Coins
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </motion.section>

      <SocialDisclaimerBanner />

      {/* Quick Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Virtual Balance"
          value={isAuthenticated ? `${fmtCoins(user?.balance)} VCOIN` : '10,000 Free'}
          sub={isAuthenticated ? 'Non-redeemable social coins' : 'Welcome bonus on signup'}
          icon={Coins}
        />
        <StatCard label="Live Games" value={games.length || 6} sub="Slots, Roulette, Cards, Dice, Crash" icon={Gamepad2} />
        <StatCard label="Fairness Standard" value="CSPRNG" sub="Versioned probability disclosure" icon={ShieldCheck} />
        <StatCard label="Top Player" value={leaders[0]?.display_name || 'Open Seat'} sub="Virtual coin leaderboard" icon={Crown} />
      </div>

      {/* Featured Games */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-amber-200">Featured Simulations</h2>
          <Link to="/lobby" className="text-xs font-medium text-amber-400 hover:underline">
            View All Games →
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {games.slice(0, 6).map((g) => (
            <Link key={g.id} to={`/games/${g.slug}`}>
              <GlassCard hover className="h-full overflow-hidden">
                <div className="relative h-40 overflow-hidden bg-obsidian-900">
                  <img
                    src={g.thumbnail_url || `/games/${g.slug}.svg`}
                    alt={g.name}
                    className="h-full w-full object-cover transition duration-500 hover:scale-105"
                  />
                  <div className="absolute right-3 top-3">
                    <Badge tone="gold">{g.category}</Badge>
                  </div>
                </div>
                <div className="space-y-2 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-amber-100">{g.name}</h3>
                    <span className="text-[11px] font-medium text-emerald-400">
                      RTP {g.probability?.rtp_percentage}%
                    </span>
                  </div>
                  <p className="line-clamp-2 text-xs text-zinc-400">{g.description}</p>
                  <div className="flex items-center justify-between pt-2 text-[11px] text-zinc-400">
                    <span>Win Prob: {((g.probability?.user_win_probability || 0) * 100).toFixed(1)}%</span>
                    <span>
                      Stake: {fmtCoins(g.min_coins)}–{fmtCoins(g.max_coins)}
                    </span>
                  </div>
                </div>
              </GlassCard>
            </Link>
          ))}
        </div>
      </section>

      {/* Leaderboard Preview */}
      <GlassCard className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-lg font-bold text-amber-200">Top Virtual Earners</h2>
          </div>
          <Link to="/leaderboard" className="text-xs text-amber-400 hover:underline">
            Full Leaderboard →
          </Link>
        </div>
        {leaders.length === 0 ? (
          <p className="py-4 text-center text-xs text-zinc-400">
            Play any game in the lobby to claim the #1 spot on the leaderboard!
          </p>
        ) : (
          <div className="divide-y divide-zinc-800/80">
            {leaders.map((entry) => (
              <div key={entry.user_id} className="flex items-center justify-between py-2.5 text-sm">
                <div className="flex items-center gap-3">
                  <span className="w-6 font-display font-bold text-amber-400">#{entry.rank}</span>
                  <span className="font-medium text-zinc-200">{entry.display_name}</span>
                  <span className="text-xs text-zinc-500">{entry.total_sessions} plays</span>
                </div>
                <span className={`font-semibold ${entry.net_profit_coins >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {entry.net_profit_coins >= 0 ? '+' : ''}
                  {fmtCoins(entry.net_profit_coins)} VCOIN
                </span>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
