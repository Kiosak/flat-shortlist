'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';

export type AdminLoginError = 'invalid_secret' | 'unknown';

interface AdminContextValue {
  isAdmin: boolean;
  authEnabled: boolean;
  login: (secret: string) => Promise<{ ok: boolean; error?: AdminLoginError }>;
  logout: () => Promise<void>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({
  initialIsAdmin,
  authEnabled,
  children,
}: {
  initialIsAdmin: boolean;
  authEnabled: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(initialIsAdmin);

  const login = useCallback(
    async (secret: string) => {
      const res = await fetch('/api/auth/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret }),
      });
      if (!res.ok) {
        const error: AdminLoginError = res.status === 401 ? 'invalid_secret' : 'unknown';
        return { ok: false, error };
      }
      setIsAdmin(true);
      router.refresh();
      return { ok: true };
    },
    [router],
  );

  const logout = useCallback(async () => {
    await fetch('/api/auth/admin', { method: 'DELETE' });
    setIsAdmin(false);
    router.refresh();
  }, [router]);

  return (
    <AdminContext.Provider value={{ isAdmin, authEnabled, login, logout }}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error('useAdmin must be used within AdminProvider');
  }
  return ctx;
}
