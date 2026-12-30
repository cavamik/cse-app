import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabaseClient';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  isPasswordRecovery: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (
    email: string,
    password: string,
    studioName?: string,
  ) => Promise<{ error: Error | null; needsEmailConfirmation?: boolean }>;
  sendPasswordReset: (email: string) => Promise<{ error: Error | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: Error | null }>;
  clearPasswordRecovery: () => void;
  signOut: () => Promise<void>;
}

function hasRecoveryParamInUrl(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.location.hash.includes('type=recovery')) return true;
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('type') === 'recovery';
  } catch {
    return false;
  }
}

function cleanRecoveryUrl() {
  if (typeof window === 'undefined') return;
  if (
    window.location.hash.includes('type=recovery') ||
    window.location.search.includes('type=recovery') ||
    window.location.search.includes('code=')
  ) {
    window.history.replaceState(null, '', window.location.pathname);
  }
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  loading: true,
  isPasswordRecovery: false,
  signIn: async () => ({ error: new Error('AuthProvider non inizializzato') }),
  signUp: async () => ({ error: new Error('AuthProvider non inizializzato') }),
  sendPasswordReset: async () => ({ error: new Error('AuthProvider non inizializzato') }),
  updatePassword: async () => ({ error: new Error('AuthProvider non inizializzato') }),
  clearPasswordRecovery: () => {},
  signOut: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(() =>
    hasRecoveryParamInUrl(),
  );

  useEffect(() => {
    let mounted = true;

    // 1. Recupera la sessione persistita (funziona anche offline in cantiere)
    supabase.auth
      .getSession()
      .then(({ data: { session: initialSession } }) => {
        if (!mounted) return;
        setSession(initialSession);
        setUser(initialSession?.user ?? null);
        setLoading(false);
      })
      .catch((err) => {
        console.error('[AuthContext] Errore nel recupero della sessione:', err);
        if (mounted) setLoading(false);
      });

    // 2. Ascolta i cambiamenti di autenticazione (login, logout, token refresh, password recovery)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, currentSession) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const trimmedEmail = email.trim().toLowerCase();
    const { error } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });
    return { error: error ? new Error(error.message) : null };
  };

  const signUp = async (
    email: string,
    password: string,
    studioName?: string,
  ): Promise<{ error: Error | null; needsEmailConfirmation?: boolean }> => {
    const trimmedEmail = email.trim().toLowerCase();
    const cleanStudioName = studioName?.trim() || '';

    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        data: {
          studio_name: cleanStudioName,
        },
      },
    });

    if (error) {
      return { error: new Error(error.message) };
    }

    if (data.session) {
      setSession(data.session);
      setUser(data.user);
      return { error: null, needsEmailConfirmation: false };
    }

    return { error: null, needsEmailConfirmation: true };
  };

  const sendPasswordReset = async (email: string) => {
    const trimmedEmail = email.trim().toLowerCase();
    const redirectTo =
      typeof window !== 'undefined' ? `${window.location.origin}/` : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
      redirectTo,
    });
    return { error: error ? new Error(error.message) : null };
  };

  const updatePassword = async (newPassword: string) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (!error) {
      setIsPasswordRecovery(false);
      cleanRecoveryUrl();
    }
    return { error: error ? new Error(error.message) : null };
  };

  const clearPasswordRecovery = () => {
    setIsPasswordRecovery(false);
    cleanRecoveryUrl();
  };

  const signOut = async () => {
    setIsPasswordRecovery(false);
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('[AuthContext] Errore durante il logout:', err);
    } finally {
      setSession(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        loading,
        isPasswordRecovery,
        signIn,
        signUp,
        sendPasswordReset,
        updatePassword,
        clearPasswordRecovery,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth deve essere utilizzato all'interno di un AuthProvider");
  }
  return context;
};
