import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadOrganization = useCallback(async () => {
    const token = localStorage.getItem('eventdesk_token');
    if (!token) {
      setOrganization(null);
      setLoading(false);
      return;
    }

    try {
      const { data } = await api.get('/auth/me');
      setOrganization(data.organization);
    } catch {
      localStorage.removeItem('eventdesk_token');
      setOrganization(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrganization();
  }, [loadOrganization]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('eventdesk_token', data.token);
    setOrganization(data.organization);
    return data.organization;
  };

  const register = async (formData) => {
    const { data } = await api.post('/auth/register', formData);
    localStorage.setItem('eventdesk_token', data.token);
    setOrganization(data.organization);
    return data.organization;
  };

  const logout = () => {
    localStorage.removeItem('eventdesk_token');
    setOrganization(null);
  };

  return (
    <AuthContext.Provider
      value={{
        organization,
        loading,
        login,
        register,
        logout,
        refreshProfile: loadOrganization,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

