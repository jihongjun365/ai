'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import type { User } from '@/types';
import { getCurrentUserAsync, signOut as signOutService, updateCurrentUser } from '@/lib/auth/service';
import { getBalance } from '@/lib/credits';

interface AuthContextType {
  user: User | null;
  balance: number;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  balance: 0,
  loading: true,
  refresh: async () => {},
  logout: async () => {},
  updateProfile: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      const u = await getCurrentUserAsync();
      setUser(u);
      setBalance(u ? getBalance(u.id) : 0);
    } catch {
      setUser(null);
      setBalance(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
    const onStorage = () => { void refresh(); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const logout = async () => {
    await signOutService();
    setUser(null);
    setBalance(0);
  };

  const updateProfile = async (updates: Partial<User>) => {
    const updated = await updateCurrentUser(updates);
    if (updated) {
      setUser(updated);
    }
  };

  return (
    <AuthContext.Provider value={{ user, balance, loading, refresh, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
