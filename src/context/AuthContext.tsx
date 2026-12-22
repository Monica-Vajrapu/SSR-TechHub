import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setAuthToken } from '../lib/api';
import type { AuthUser, Membership } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  membership: Membership | null;
  pendingMembershipOffer: boolean;
  setPendingMembershipOffer: (val: boolean) => void;
  setSession: (token: string, user: AuthUser, membership: Membership | null, showOffer?: boolean) => void;
  updateMembership: (membership: Membership | null) => void;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [pendingMembershipOffer, setPendingMembershipOffer] = useState(false);

  const setSession = useCallback(
    (token: string, nextUser: AuthUser, nextMembership: Membership | null, showOffer = false) => {
      setAuthToken(token);
      setUser(nextUser);
      setMembership(nextMembership);
      setPendingMembershipOffer(showOffer);
    },
    []
  );

  const updateMembership = useCallback((nextMembership: Membership | null) => {
    setMembership(nextMembership);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear client state regardless of network status
    }
    setAuthToken(null);
    setUser(null);
    setMembership(null);
    setPendingMembershipOffer(false);
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const res = await apiRequest<{ user: AuthUser; membership: Membership | null }>('/api/auth/me');
      setUser(res.user);
      setMembership(res.membership);
    } catch {
      setAuthToken(null);
      setUser(null);
      setMembership(null);
    }
  }, []);

  // Student session heartbeat so admin sees live logged-in students accurately
  useEffect(() => {
    if (!user || user.role !== 'student') return;
    const interval = window.setInterval(() => {
      apiRequest('/api/auth/heartbeat', { method: 'POST' }).catch(() => {
        // If session was force-logged-out by admin, clear session locally
        setAuthToken(null);
        setUser(null);
        setMembership(null);
        setPendingMembershipOffer(false);
      });
    }, 30000);
    return () => window.clearInterval(interval);
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        membership,
        pendingMembershipOffer,
        setPendingMembershipOffer,
        setSession,
        updateMembership,
        logout,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
