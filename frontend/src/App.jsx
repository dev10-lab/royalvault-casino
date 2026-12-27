import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoadingScreen } from './components/UI';

import UserLayout from './layouts/UserLayout';
import AdminLayout from './layouts/AdminLayout';

import HomeDashboard from './pages/HomeDashboard';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import LobbyPage from './pages/LobbyPage';
import GameDetailPage from './pages/GameDetailPage';
import WalletPage from './pages/WalletPage';
import GameHistoryPage from './pages/GameHistoryPage';
import LeaderboardPage from './pages/LeaderboardPage';
import DailyRewardsPage from './pages/DailyRewardsPage';
import NotificationsPage from './pages/NotificationsPage';
import ProfilePage from './pages/ProfilePage';
import SecuritySettingsPage from './pages/SecuritySettingsPage';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminGames from './pages/admin/AdminGames';
import AdminProbabilities from './pages/admin/AdminProbabilities';
import AdminWallets from './pages/admin/AdminWallets';
import { AdminAuditLogs, AdminRewards, AdminRoles, AdminSettings } from './pages/admin/AdminMiscPages';

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Dedicated Full-Viewport Game Room (No Dashboard Sidebar) */}
          <Route path="/games/:slug" element={<GameDetailPage />} />

          {/* User Application Layout */}
          <Route element={<UserLayout />}>
            <Route path="/" element={<HomeDashboard />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/lobby" element={<LobbyPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/wallet" element={<ProtectedRoute><WalletPage /></ProtectedRoute>} />
            <Route path="/history" element={<ProtectedRoute><GameHistoryPage /></ProtectedRoute>} />
            <Route path="/rewards" element={<ProtectedRoute><DailyRewardsPage /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="/security" element={<ProtectedRoute><SecuritySettingsPage /></ProtectedRoute>} />
          </Route>

          {/* Dedicated Admin Dashboard Layout */}
          <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="games" element={<AdminGames />} />
            <Route path="game-config" element={<AdminGames />} />
            <Route path="probabilities" element={<AdminProbabilities />} />
            <Route path="wallets" element={<AdminWallets />} />
            <Route path="rewards" element={<AdminRewards />} />
            <Route path="analytics" element={<AdminDashboard />} />
            <Route path="activity" element={<AdminAuditLogs />} />
            <Route path="audit-logs" element={<AdminAuditLogs />} />
            <Route path="roles" element={<AdminRoles />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
