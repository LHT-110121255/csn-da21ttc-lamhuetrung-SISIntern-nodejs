import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, tokenStorage } from '@/lib/api';
import type { ApiResponse, AuthTokens, Role, User } from '@/types';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasPermission: (code: string) => boolean;
  login: (email: string, password: string) => Promise<User>;
  demoLogin: (role: Role) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const { data } = await api.get<ApiResponse<User>>('/auth/me');
      setUser(data.data);
    } catch {
      tokenStorage.clear();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    const onUnauthorized = () => {
      tokenStorage.clear();
      setUser(null);
    };
    window.addEventListener('sisintern:unauthorized', onUnauthorized);
    return () => window.removeEventListener('sisintern:unauthorized', onUnauthorized);
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const { data } = await api.post<ApiResponse<AuthTokens>>('/auth/login', {
      email,
      password,
    });
    const payload = data.data;
    tokenStorage.setTokens(payload.accessToken, payload.refreshToken);
    setUser(payload.user);
    return payload.user;
  }, []);

  const demoLogin = useCallback(async (role: Role) => {
    const { data } = await api.post<ApiResponse<AuthTokens>>('/auth/demo-login', {
      role,
    });
    const payload = data.data;
    tokenStorage.setTokens(payload.accessToken, payload.refreshToken);
    setUser(payload.user);
    return payload.user;
  }, []);

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  const hasPermission = useCallback(
    (code: string) => {
      if (!user) return false;
      if (user.role === 'ADMIN') return true;
      return Boolean(user.permissions?.includes(code));
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        hasPermission,
        login,
        demoLogin,
        logout,
        refreshUser,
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
