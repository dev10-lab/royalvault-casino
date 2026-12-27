import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { tokenStore } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    const token = tokenStore.getAccess();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data);
      return data;
    } catch {
      tokenStore.clear();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
    const handleLogout = () => setUser(null);
    window.addEventListener('rv:auth-logout', handleLogout);
    return () => window.removeEventListener('rv:auth-logout', handleLogout);
  }, [fetchMe]);

  const login = async (identifier, password) => {
    const { data } = await api.post('/auth/login', { identifier, password });
    tokenStore.set(data.access_token, data.refresh_token);
    setUser(data.user);
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    tokenStore.set(data.access_token, data.refresh_token);
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    const refreshToken = tokenStore.getRefresh();
    try {
      await api.post('/auth/logout', { refresh_token: refreshToken });
    } catch {
      // ignore network error on logout
    } finally {
      tokenStore.clear();
      setUser(null);
    }
  };

  const updateBalance = (newBalance) => {
    setUser((prev) => (prev ? { ...prev, balance: newBalance } : prev));
  };

  const isAdmin = Boolean(
    user?.roles?.some((r) => r === 'super_admin' || r === 'admin' || r === 'moderator')
  );
  const isSuperAdmin = Boolean(user?.roles?.includes('super_admin'));

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin,
        isSuperAdmin,
        login,
        register,
        logout,
        refreshUser: fetchMe,
        updateBalance,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
