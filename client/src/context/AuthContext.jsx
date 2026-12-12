import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI, getStoredToken, setStoredToken } from '../services/api';

const AuthContext = createContext(null);

function detectPortal() {
  return window.location.pathname.startsWith('/admin') ? 'admin' : 'user';
}

export function AuthProvider({ children }) {
  const [portal, setPortal] = useState(detectPortal);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getStoredToken(detectPortal())));

  const logout = useCallback(() => {
    const activePortal = detectPortal();
    setStoredToken(null, activePortal);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async (portalOverride) => {
    const targetPortal = portalOverride || detectPortal();
    const token = getStoredToken(targetPortal);
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    setLoading(true);
    try {
      const res = await authAPI.me();
      if (
        (targetPortal === 'admin' && res.data.user.role !== 'admin') ||
        (targetPortal === 'user' && res.data.user.role === 'admin')
      ) {
        setStoredToken(null, targetPortal);
        setUser(null);
        return null;
      }
      setUser(res.data.user);
      return res.data.user;
    } catch {
      setStoredToken(null, targetPortal);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const syncPortal = useCallback(
    (nextPortal) => {
      const targetPath = nextPortal === 'admin' ? '/admin/login' : '/login';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      setPortal(nextPortal);
      refreshUser(nextPortal);
    },
    [refreshUser]
  );

  useEffect(() => {
    let active = true;
    const currentPortal = detectPortal();
    const token = getStoredToken(currentPortal);
    if (token) {
      authAPI
        .me()
        .then((res) => {
          if (!active) return;
          if (
            (currentPortal === 'admin' && res.data.user.role !== 'admin') ||
            (currentPortal === 'user' && res.data.user.role === 'admin')
          ) {
            setStoredToken(null, currentPortal);
            setUser(null);
          } else {
            setUser(res.data.user);
          }
        })
        .catch(() => {
          if (active) {
            setStoredToken(null, currentPortal);
            setUser(null);
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    const handlePopState = () => {
      const next = detectPortal();
      setPortal(next);
      refreshUser(next);
    };
    const handleUnauthorized = () => logout();
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      active = false;
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, [logout, refreshUser]);

  const login = async (credentials) => {
    const targetPortal = credentials.portal || detectPortal();
    const res = await authAPI.login(credentials);
    setStoredToken(res.data.token, targetPortal);
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await authAPI.register(payload);
    setStoredToken(res.data.token, 'user');
    setUser(res.data.user);
    return res.data.user;
  };

  const updateProfile = async (payload) => {
    const res = await authAPI.updateProfile(payload);
    setUser(res.data.user);
    return res.data.user;
  };

  return (
    <AuthContext.Provider
      value={{ user, portal, loading, login, register, logout, refreshUser, updateProfile, syncPortal }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
