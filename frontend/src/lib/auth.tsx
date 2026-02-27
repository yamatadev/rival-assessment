'use client';

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import Cookies from 'js-cookie';
import api from './api';
import { User, AuthTokens } from '@/types';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

function parseJwt(token: string): { sub: string; email: string } | null {
  try {
    const base64 = token.split('.')[1];
    const json = atob(base64.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json) as { sub: string; email: string };
  } catch {
    return null;
  }
}

function setTokenCookies(tokens: AuthTokens): void {
  Cookies.set('accessToken', tokens.accessToken, {
    expires: 1 / 96, // ~15 minutes
    sameSite: 'strict',
  });
  Cookies.set('refreshToken', tokens.refreshToken, {
    expires: 7,
    sameSite: 'strict',
  });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = Cookies.get('accessToken');
    if (token) {
      const payload = parseJwt(token);
      if (payload) {
        setUser({ id: payload.sub, email: payload.email });
      } else {
        Cookies.remove('accessToken');
        Cookies.remove('refreshToken');
      }
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<void> => {
      const { data } = await api.post<AuthTokens>('/auth/login', {
        email,
        password,
      });
      setTokenCookies(data);
      setUser(data.user);
    },
    [],
  );

  const register = useCallback(
    async (email: string, password: string): Promise<void> => {
      const { data } = await api.post<AuthTokens>('/auth/register', {
        email,
        password,
      });
      setTokenCookies(data);
      setUser(data.user);
    },
    [],
  );

  const logout = useCallback((): void => {
    Cookies.remove('accessToken');
    Cookies.remove('refreshToken');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
