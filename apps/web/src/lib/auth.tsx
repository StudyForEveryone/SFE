'use client';

import type { Me, UpdateMeInput } from '@sfe/shared';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from './api';
import { bareApi, clearTokens, getRefreshToken, refreshTokens, setTokens } from './auth-store';

interface AuthContextValue {
  me: Me | null;
  /** 저장된 로그인 복원 시도가 끝났는지 */
  ready: boolean;
  login: (handle: string) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  logout: () => Promise<void>;
  updateMe: (input: UpdateMeInput) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (getRefreshToken() && (await refreshTokens())) {
        const user = await api.getMe().catch(() => null);
        if (!cancelled) setMe(user);
      }
      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (handle: string) => {
    const res = await bareApi.devLogin(handle);
    setTokens(res.tokens);
    setMe(res.user);
  }, []);

  const loginWithGoogle = useCallback(async (idToken: string) => {
    const res = await bareApi.googleLogin(idToken);
    setTokens(res.tokens);
    setMe(res.user);
  }, []);

  const logout = useCallback(async () => {
    const rt = getRefreshToken();
    if (rt) await bareApi.logout(rt).catch(() => undefined);
    clearTokens();
    setMe(null);
    qc.removeQueries();
  }, [qc]);

  const updateMe = useCallback(async (input: UpdateMeInput) => {
    setMe(await api.updateMe(input));
  }, []);

  const value = useMemo(
    () => ({ me, ready, login, loginWithGoogle, logout, updateMe }),
    [me, ready, login, loginWithGoogle, logout, updateMe],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
