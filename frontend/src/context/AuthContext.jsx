import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('eventify_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [organization, setOrganization] = useState(() => {
    try {
      const saved = localStorage.getItem('eventify_org');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const persistSession = (token, userData, orgData = null) => {
    localStorage.setItem('eventify_token', token);
    localStorage.setItem('eventify_user', JSON.stringify(userData));
    if (orgData) {
      localStorage.setItem('eventify_org', JSON.stringify(orgData));
    } else {
      localStorage.removeItem('eventify_org');
    }
    setUser(userData);
    setOrganization(orgData);
  };

  const clearSession = useCallback(() => {
    localStorage.removeItem('eventify_token');
    localStorage.removeItem('eventify_user');
    localStorage.removeItem('eventify_org');
    setUser(null);
    setOrganization(null);
  }, []);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem('eventify_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      setOrganization(res.data.organization || null);
      localStorage.setItem('eventify_user', JSON.stringify(res.data.user));
      if (res.data.organization) {
        localStorage.setItem('eventify_org', JSON.stringify(res.data.organization));
      }
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const registerOrganization = async (formData) => {
    const res = await api.post('/auth/register', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    persistSession(res.data.token, res.data.user, res.data.organization);
    return res.data;
  };

  const loginOrganization = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    persistSession(res.data.token, res.data.user, res.data.organization);
    return res.data;
  };

  const loginAdmin = async (email, password) => {
    const res = await api.post('/auth/admin/login', { email, password });
    persistSession(res.data.token, res.data.user, null);
    return res.data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    clearSession();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        organization,
        setOrganization,
        loading,
        isAuthenticated: Boolean(user),
        isOrganization: user?.role === 'organization',
        isAdmin: user?.role === 'admin',
        registerOrganization,
        loginOrganization,
        loginAdmin,
        logout,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
