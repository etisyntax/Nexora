import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getDashboardPathForRole, supabase } from '../lib/supabase';

const AuthContext = createContext(null);

const ACTIVITY_KEY = 'nexora_last_active_at';
const MAX_IDLE_MS = 12 * 60 * 60 * 1000; // Auto-logout after 12 hours of inactivity

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const touchActivity = useCallback(() => {
    try {
      localStorage.setItem(ACTIVITY_KEY, String(Date.now()));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const isSessionExpiredByIdle = useCallback(() => {
    try {
      const last = Number(localStorage.getItem(ACTIVITY_KEY) || 0);
      return last > 0 && Date.now() - last > MAX_IDLE_MS;
    } catch {
      return false;
    }
  }, []);

  const clearAuthState = useCallback(() => {
    setSession(null);
    setUser(null);
    setProfile(null);
    try {
      localStorage.removeItem(ACTIVITY_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const fetchProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      return null;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, phone, company_name, avatar_url, role, is_active')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.error('Error fetching profile:', error.message);
      setProfile(null);
      return null;
    }

    setProfile(data);
    return data;
  }, []);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const currentSession = data.session ?? null;

      if (currentSession && isSessionExpiredByIdle()) {
        await supabase.auth.signOut();
        if (active) {
          clearAuthState();
          setLoading(false);
        }
        return;
      }

      setSession(currentSession);
      setUser(currentSession?.user ?? null);

      if (currentSession?.user?.id) {
        touchActivity();
        await fetchProfile(currentSession.user.id);
      } else {
        setProfile(null);
      }

      if (active) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!active) return;

      if (event === 'SIGNED_OUT' || !nextSession) {
        clearAuthState();
        setLoading(false);
        return;
      }

      if (isSessionExpiredByIdle()) {
        await supabase.auth.signOut();
        if (active) {
          clearAuthState();
          setLoading(false);
        }
        return;
      }

      setSession(nextSession);
      setUser(nextSession.user ?? null);

      if (nextSession.user?.id) {
        touchActivity();
        await fetchProfile(nextSession.user.id);
      } else {
        setProfile(null);
      }

      if (active) setLoading(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [fetchProfile, isSessionExpiredByIdle, touchActivity, clearAuthState]);

  // Track user interactions while logged in and auto-logout if idle too long
  useEffect(() => {
    if (!session) return undefined;

    const handleActivity = () => {
      if (isSessionExpiredByIdle()) {
        supabase.auth.signOut().then(() => clearAuthState());
        return;
      }
      touchActivity();
    };

    const events = ['click', 'keydown', 'scroll', 'touchstart'];
    events.forEach((evt) => window.addEventListener(evt, handleActivity, { passive: true }));

    const interval = window.setInterval(() => {
      if (isSessionExpiredByIdle()) {
        supabase.auth.signOut().then(() => clearAuthState());
      }
    }, 60 * 1000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, handleActivity));
      window.clearInterval(interval);
    };
  }, [session, isSessionExpiredByIdle, touchActivity, clearAuthState]);

  const signIn = async ({ email, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) return { error };

    touchActivity();
    const loadedProfile = await fetchProfile(data.user.id);
    return { error: null, profile: loadedProfile };
  };

  const signUp = async ({ email, password, fullName, phone, companyName }) => {
    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          phone: phone?.trim() || null,
          company_name: companyName?.trim() || null,
        },
      },
    });
    if (error) return { error };

    if (data.session && data.user?.id) {
      touchActivity();
      await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim(),
          phone: phone?.trim() || null,
          company_name: companyName?.trim() || null,
        })
        .eq('id', data.user.id);
      await fetchProfile(data.user.id);
    }

    return { error: null, data };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    clearAuthState();
  };

  const refreshProfile = useCallback(async () => {
    if (!user?.id) return null;
    return fetchProfile(user.id);
  }, [user?.id, fetchProfile]);

  const role = profile?.role ?? null;
  const isActive = Boolean(profile?.is_active);
  const isAuthenticated = Boolean(session && user && profile && role && isActive);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        role,
        isActive,
        isAuthenticated,
        loading,
        dashboardPath: getDashboardPathForRole(role),
        signIn,
        signUp,
        signOut,
        refreshProfile,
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