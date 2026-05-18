import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null); // In-memory only
  const [loading, setLoading] = useState(true);
  // Expose setter for axios interceptor to call
  const setTokenRef = useRef(null);

  // Initialize from localStorage (refresh token) + try silent refresh
  useEffect(() => {
    const storedUser = localStorage.getItem('ss_user');
    const storedRefreshToken = localStorage.getItem('ss_refresh_token');

    const init = async () => {
      if (storedRefreshToken && storedUser) {
        try {
          // Silently get a new access token
          const res = await api.post('/api/auth/refresh', {
            refreshToken: storedRefreshToken,
          });
          const { accessToken: newAccess, refreshToken: newRefresh } = res.data;

          localStorage.setItem('ss_refresh_token', newRefresh);
          localStorage.setItem('ss_user', storedUser); // keep until /me updates it
          api.defaults.headers.common['Authorization'] = `Bearer ${newAccess}`;

          setAccessToken(newAccess);
          setUser(JSON.parse(storedUser));

          // Fetch fresh user data
          api.get('/api/auth/me').then((r) => {
            setUser(r.data.user);
            localStorage.setItem('ss_user', JSON.stringify(r.data.user));
          }).catch(() => {});
        } catch {
          // Refresh failed — clear storage
          localStorage.removeItem('ss_refresh_token');
          localStorage.removeItem('ss_user');
        }
      }
      setLoading(false);
    };

    init();
  }, []);

  // Allow axios interceptor to inject a new access token after silent refresh
  const updateAccessToken = useCallback((newToken) => {
    setAccessToken(newToken);
    api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
  }, []);

  const login = useCallback(async (email, password) => {
    const response = await api.post('/api/auth/login', { email, password });
    const { accessToken: newAccess, refreshToken: newRefresh, user: newUser } = response.data;

    localStorage.setItem('ss_refresh_token', newRefresh);
    localStorage.setItem('ss_user', JSON.stringify(newUser));
    api.defaults.headers.common['Authorization'] = `Bearer ${newAccess}`;

    setAccessToken(newAccess);
    setUser(newUser);

    return newUser;
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem('ss_refresh_token');
    try {
      if (refreshToken) {
        await api.post('/api/auth/logout', { refreshToken });
      }
    } catch (_) {}

    localStorage.removeItem('ss_refresh_token');
    localStorage.removeItem('ss_user');
    delete api.defaults.headers.common['Authorization'];
    setAccessToken(null);
    setUser(null);
  }, []);

  const isAuthenticated = !!accessToken && !!user;

  return (
    <AuthContext.Provider value={{
      user,
      token: accessToken, // Keep `token` for backward compat
      login,
      logout,
      isAuthenticated,
      loading,
      updateAccessToken,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
