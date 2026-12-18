import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import axiosClient, { registerUnauthorizedHandler, setAuthToken } from '../api/axiosClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [consultantProfile, setConsultantProfile] = useState(null);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setConsultantProfile(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(clearSession);
    let active = true;

    async function bootstrap() {
      try {
        const metaRes = await axiosClient.get('/meta');
        if (active) setMeta(metaRes);
      } catch {
        // handled cleanly by consumers if needed
      } finally {
        if (active) setLoading(false);
      }
    }
    bootstrap();

    return () => {
      active = false;
    };
  }, [clearSession]);

  const applyAuthPayload = useCallback((res) => {
    if (res?.token) setAuthToken(res.token);
    setUser(res?.user || null);
    setConsultantProfile(res?.consultantProfile || null);
    return res;
  }, []);

  const login = async (credentials) => {
    const res = await axiosClient.post('/auth/login', credentials);
    return applyAuthPayload(res);
  };

  const register = async (payload) => {
    const res = await axiosClient.post('/auth/register', payload);
    return applyAuthPayload(res);
  };

  const loginAdmin = async (password) => {
    const res = await axiosClient.post('/auth/admin/login', { password });
    return applyAuthPayload(res);
  };

  const claimAdmin = async (password) => {
    const res = await axiosClient.post('/auth/admin/claim', { password });
    return applyAuthPayload(res);
  };

  const demoLogin = async (userId) => {
    const res = await axiosClient.post('/auth/demo-login', { userId });
    return applyAuthPayload(res);
  };

  const refreshMe = useCallback(async () => {
    const res = await axiosClient.get('/auth/me');
    setUser(res?.user || null);
    setConsultantProfile(res?.consultantProfile || null);
    return res;
  }, []);

  const logout = () => {
    clearSession();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        consultantProfile,
        setConsultantProfile,
        setUser,
        meta,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'ADMIN',
        isConsultant: user?.role === 'CONSULTANT',
        isClient: user?.role === 'CLIENT',
        login,
        register,
        loginAdmin,
        claimAdmin,
        demoLogin,
        refreshMe,
        logout,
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
