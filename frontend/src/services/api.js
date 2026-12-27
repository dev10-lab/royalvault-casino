import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000, // Generous timeout for Render free-tier cold starts
  headers: { 'Content-Type': 'application/json' },
});

const TOKEN_KEY = 'rv_access_token';
const REFRESH_KEY = 'rv_refresh_token';

export const tokenStore = {
  getAccess: () => localStorage.getItem(TOKEN_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  set: (access, refresh) => {
    if (access) localStorage.setItem(TOKEN_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

api.interceptors.request.use((config) => {
  const token = tokenStore.getAccess();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    // One-time retry on transient network / Render cold-start 502/503
    if (
      !original?._retriedNetwork &&
      (!error.response || error.response.status === 502 || error.response.status === 503)
    ) {
      original._retriedNetwork = true;
      await new Promise((res) => setTimeout(res, 1500));
      return api(original);
    }

    if (
      error.response?.status === 401 &&
      !original?._retryAuth &&
      !original?.url?.includes('/auth/login') &&
      !original?.url?.includes('/auth/refresh')
    ) {
      const refreshToken = tokenStore.getRefresh();
      if (refreshToken) {
        original._retryAuth = true;
        try {
          if (!refreshPromise) {
            refreshPromise = axios
              .post(`${API_BASE_URL}/auth/refresh`, { refresh_token: refreshToken })
              .finally(() => {
                refreshPromise = null;
              });
          }
          const { data } = await refreshPromise;
          tokenStore.set(data.access_token, data.refresh_token);
          original.headers.Authorization = `Bearer ${data.access_token}`;
          return api(original);
        } catch {
          tokenStore.clear();
          window.dispatchEvent(new Event('rv:auth-logout'));
        }
      }
    }

    return Promise.reject(error);
  }
);

export function getApiError(err, fallback = 'Something went wrong. Please try again.') {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  if (err?.message === 'Network Error') {
    return 'Unable to reach server. If hosted on free tier, the backend may be waking up — please retry in a moment.';
  }
  return fallback;
}

export default api;
