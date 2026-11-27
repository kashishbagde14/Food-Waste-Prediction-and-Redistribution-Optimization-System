import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase, getSupabaseConfig, initSupabaseClient } from '../lib/supabaseClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [client, setClient] = useState(() => supabase);
  const [config, setConfig] = useState(() => getSupabaseConfig());
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(client));
  const [authError, setAuthError] = useState(null);

  // Fetch or upsert user profile from public.profiles table
  const fetchProfile = useCallback(async (supabaseClient, userId, userEmail, userMeta = {}) => {
    if (!supabaseClient || !userId) return null;

    try {
      const { data, error } = await supabaseClient
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error && error.code === 'PGRST116') {
        // Record does not exist yet; upsert initial profile based on user metadata
        const newProfile = {
          id: userId,
          email: userEmail,
          role: userMeta.role || 'restaurant',
          full_name: userMeta.full_name || userEmail.split('@')[0],
          organization_name: userMeta.organization || '',
        };

        const { data: inserted, error: insertError } = await supabaseClient
          .from('profiles')
          .upsert(newProfile)
          .select()
          .single();

        if (insertError) {
          console.warn('Profile auto-creation note (check RLS / supabase_schema.sql):', insertError.message);
          return newProfile;
        }
        return inserted;
      }

      if (error) {
        console.warn('Profile fetch notification:', error.message);
        return {
          id: userId,
          email: userEmail,
          role: userMeta.role || 'restaurant',
          full_name: userMeta.full_name || userEmail.split('@')[0],
          organization_name: userMeta.organization || '',
        };
      }

      return data;
    } catch (err) {
      console.error('Profile fetch exception:', err);
      return {
        id: userId,
        email: userEmail,
        role: userMeta.role || 'restaurant',
        full_name: userMeta.full_name || userEmail.split('@')[0],
        organization_name: userMeta.organization || '',
      };
    }
  }, []);

  // Listen for Supabase auth state changes
  useEffect(() => {
    if (!client) {
      return;
    }

    let isMounted = true;

    // Get initial session
    client.auth.getSession().then(async ({ data: { session: initialSession } }) => {
      if (!isMounted) return;
      setSession(initialSession);
      setUser(initialSession?.user ?? null);

      if (initialSession?.user) {
        const userProf = await fetchProfile(
          client,
          initialSession.user.id,
          initialSession.user.email,
          initialSession.user.user_metadata
        );
        if (isMounted) setProfile(userProf);
      }
      if (isMounted) setLoading(false);
    }).catch((err) => {
      console.warn('Supabase getSession notification:', err);
      if (isMounted) setLoading(false);
    });

    const { data: { subscription } } = client.auth.onAuthStateChange(
      async (event, newSession) => {
        if (!isMounted) return;
        setSession(newSession);
        setUser(newSession?.user ?? null);

        if (newSession?.user) {
          const userProf = await fetchProfile(
            client,
            newSession.user.id,
            newSession.user.email,
            newSession.user.user_metadata
          );
          if (isMounted) setProfile(userProf);
        } else {
          if (isMounted) setProfile(null);
        }
        if (isMounted) setLoading(false);
      }
    );

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, [client, fetchProfile]);

  // Sign up with Role & metadata
  const signUp = async ({ email, password, role, fullName, organization }) => {
    setAuthError(null);
    if (!client || !config.isConfigured) {
      throw new Error('Supabase is not configured. Please supply your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
    }

    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: {
          role,
          full_name: fullName,
          organization: organization || '',
        },
      },
    });

    if (error) {
      setAuthError(error.message);
      throw error;
    }

    // Attempt direct profile upsert for immediate consistency
    if (data.user) {
      const prof = await fetchProfile(client, data.user.id, data.user.email, {
        role,
        full_name: fullName,
        organization,
      });
      setProfile(prof);
    }

    return data;
  };

  // Sign in
  const signIn = async ({ email, password }) => {
    setAuthError(null);
    if (!client || !config.isConfigured) {
      throw new Error('Supabase is not configured. Please supply your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
    }

    const { data, error } = await client.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setAuthError(error.message);
      throw error;
    }

    if (data.user) {
      const prof = await fetchProfile(
        client,
        data.user.id,
        data.user.email,
        data.user.user_metadata
      );
      setProfile(prof);
    }

    return data;
  };

  // Sign out
  const signOut = async () => {
    setAuthError(null);
    if (client) {
      await client.auth.signOut();
    }
    setUser(null);
    setProfile(null);
    setSession(null);
  };

  // Save Supabase credentials directly from browser UI
  const saveCredentials = (url, anonKey) => {
    try {
      localStorage.setItem('feedforward_supabase_url', url.trim());
      localStorage.setItem('feedforward_supabase_key', anonKey.trim());
      const newClient = initSupabaseClient(url.trim(), anonKey.trim());
      setClient(newClient);
      setConfig(getSupabaseConfig());
      setAuthError(null);
      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  const clearCredentials = () => {
    localStorage.removeItem('feedforward_supabase_url');
    localStorage.removeItem('feedforward_supabase_key');
    setClient(null);
    setConfig(getSupabaseConfig());
    setUser(null);
    setProfile(null);
    setSession(null);
  };

  const value = {
    client,
    user,
    profile,
    session,
    loading,
    authError,
    setAuthError,
    isConfigured: config.isConfigured,
    config,
    signUp,
    signIn,
    signOut,
    saveCredentials,
    clearCredentials,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
