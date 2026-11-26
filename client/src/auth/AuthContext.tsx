import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { api, getToken, setToken } from '../api/client';
import type { UserDto } from '../api/client';

interface AuthCtx {
  user: UserDto | null;
  loading: boolean;
  login: (n: string, p: string) => Promise<UserDto>;
  register: (n: string, r: string, p: string) => Promise<UserDto>;
  logout: () => Promise<void>;
}
const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null);
  const [loading, setLoading] = useState(true);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    (async () => {
      if (getToken()) {
        try { setUser(await api.me()); } catch { setToken(null); }
      }
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (timer.current) window.clearInterval(timer.current);
    if (user) {
      api.heartbeat().catch(() => undefined);
      timer.current = window.setInterval(() => api.heartbeat().catch(() => undefined), 25000);
    }
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [user]);

  const login = useCallback(async (n: string, p: string) => {
    const r = await api.login(n, p);
    setToken(r.token); setUser(r.user);
    return r.user;
  }, []);
  const register = useCallback((n: string, r: string, p: string) => api.register(n, r, p), []);
  const logout = useCallback(async () => {
    try { await api.logout(); } catch { /* ignore */ }
    setToken(null); setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth outside provider');
  return v;
}