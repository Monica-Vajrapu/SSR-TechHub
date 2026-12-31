import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { ApiError, apiRequest, setAuthToken, setUnauthorizedHandler } from '../lib/api';
import { auth, logOutFirebase, signInWithGoogle } from '../lib/firebase';
import type { AuthUser, Membership } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  membership: Membership | null;
  pendingMembershipOffer: boolean;
  setPendingMembershipOffer: (val: boolean) => void;
  pendingIdCardPrompt: boolean;
  setPendingIdCardPrompt: (val: boolean) => void;
  setSession: (token: string, user: AuthUser, membership: Membership | null, showOffer?: boolean) => void;
  signInWithGoogleAccount: () => Promise<AuthUser>;
  updateMembership: (membership: Membership | null) => void;
  updateCourseProgress: (progressPct: number) => void;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [pendingMembershipOffer, setPendingMembershipOffer] = useState(false);
  const [pendingIdCardPrompt, setPendingIdCardPrompt] = useState(false);

  const clearClientSession = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setMembership(null);
    setPendingMembershipOffer(false);
    setPendingIdCardPrompt(false);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearClientSession);
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [clearClientSession]);

  // Restore persistent session cookie automatically on page load / refresh / tab reopen
  useEffect(() => {
    let active = true;
    apiRequest<{ user: AuthUser; membership: Membership | null }>('/api/auth/me')
      .then((res) => {
        if (!active) return;
        setUser((prev) => prev ?? res.user);
        setMembership((prev) => prev ?? res.membership);
      })
      .catch(() => {
        // Guest visitor or signed-out user — stay cleanly signed out
      });
    return () => {
      active = false;
    };
  }, []);

  // Restore persistent Google (Firebase Auth) sessions automatically across refreshes and restarts
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!active || !fbUser) return;
      try {
        const idToken = await fbUser.getIdToken();
        const res = await apiRequest<{
          user: AuthUser;
          hasActiveMembership: boolean;
          membership: Membership | null;
        }>('/api/auth/firebase-session', {
          method: 'POST',
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (!active) return;
        setAuthToken(null);
        setUser(res.user);
        setMembership(res.membership);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401 && active) {
          clearClientSession();
        }
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [clearClientSession]);

  const setSession = useCallback(
    (token: string, nextUser: AuthUser, nextMembership: Membership | null, showOffer = false) => {
      setAuthToken(token);
      setUser(nextUser);
      setMembership(nextMembership);
      setPendingMembershipOffer(showOffer);
      setPendingIdCardPrompt(nextUser.role === 'student');
    },
    []
  );

  const signInWithGoogleAccount = useCallback(async (): Promise<AuthUser> => {
    const cred = await signInWithGoogle();
    const idToken = await cred.user.getIdToken();
    const res = await apiRequest<{
      user: AuthUser;
      hasActiveMembership: boolean;
      membership: Membership | null;
    }>('/api/auth/firebase-session', {
      method: 'POST',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    setAuthToken(null);
    setUser(res.user);
    setMembership(res.membership);
    setPendingMembershipOffer(false);
    setPendingIdCardPrompt(res.user.role === 'student' && !res.user.hasIdCard);
    return res.user;
  }, []);

  const updateMembership = useCallback((nextMembership: Membership | null) => {
    setMembership(nextMembership);
  }, []);

  const updateCourseProgress = useCallback((progressPct: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(Number(progressPct) || 0)));
    setUser((prev) => {
      if (!prev || prev.courseProgressPct === clamped) return prev;
      return { ...prev, courseProgressPct: clamped };
    });
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear client state regardless of network status
    }
    if (auth.currentUser) {
      try {
        await logOutFirebase();
      } catch {
        // Ignore Firebase sign-out errors
      }
    }
    clearClientSession();
  }, [clearClientSession]);

  const refreshMe = useCallback(async () => {
    try {
      const res = await apiRequest<{ user: AuthUser; membership: Membership | null }>('/api/auth/me');
      setUser(res.user);
      setMembership(res.membership);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearClientSession();
      }
    }
  }, [clearClientSession]);

  const userId = user?.id;
  const userRole = user?.role;

  // Student session heartbeat so admin sees live logged-in students accurately
  useEffect(() => {
    if (!userId || userRole !== 'student') return;
    const interval = window.setInterval(() => {
      apiRequest('/api/auth/heartbeat', { method: 'POST' }).catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          clearClientSession();
        }
      });
    }, 30000);
    return () => window.clearInterval(interval);
  }, [userId, userRole, clearClientSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        membership,
        pendingMembershipOffer,
        setPendingMembershipOffer,
        pendingIdCardPrompt,
        setPendingIdCardPrompt,
        setSession,
        signInWithGoogleAccount,
        updateMembership,
        updateCourseProgress,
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
