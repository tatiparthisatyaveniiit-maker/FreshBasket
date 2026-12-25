import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getToken, setToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authConfig, setAuthConfig] = useState({
    expectedDeliveryTime: '5:00 PM',
  });

  useEffect(() => {
    apiRequest('/auth/config')
      .then((data) => {
        setAuthConfig({
          expectedDeliveryTime: data.expectedDeliveryTime || '5:00 PM',
        });
      })
      .catch(() => {});
  }, []);

  const loadAdminSession = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest('/auth/me');
      if (data.user?.role === 'admin') {
        setUser(data.user);
      } else {
        setToken('');
        setUser(null);
      }
    } catch {
      setToken('');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminSession();
  }, [loadAdminSession]);

  const login = useCallback(async (email, password) => {
    const data = await apiRequest('/auth/admin/login', {
      method: 'POST',
      body: { email, password },
    });
    if (data.user?.role !== 'admin') {
      throw new Error('This login is reserved for authorized admin accounts.');
    }
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    setToken('');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authConfig,
        isAdmin: user?.role === 'admin',
        login,
        logout,
        refreshUser: loadAdminSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
