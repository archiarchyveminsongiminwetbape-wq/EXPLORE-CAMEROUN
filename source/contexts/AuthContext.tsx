// AuthContext.tsx
import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { User, Session, AuthChangeEvent } from '@supabase/supabase-js';

interface UserProfile {
  id: string;
  email?: string;
  full_name?: string;
  role?: string;
  created_at?: string;
  updated_at?: string;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null; profile?: UserProfile | null }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{
    error: Error | null;
    requiresEmailConfirmation?: boolean;
  }>;
  signOut: () => Promise<void>;
  isAdmin: boolean;
  isOwner: boolean;
  currency: {
    currency: {
      code: string;
      symbol: string;
      name: string;
      rate: number;
    };
    formatPrice: (amount: number, currencyCode?: string) => string;
  };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchProfile = useCallback(async (authUser: User): Promise<UserProfile> => {
    try {
      const { data, error: fetchError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      if (fetchError) {
        throw new Error(`Impossible de charger votre profil : ${fetchError.message}`);
      }

      const email = authUser.email || '';
      const metadataName = typeof authUser.user_metadata?.full_name === 'string'
        ? authUser.user_metadata.full_name.trim()
        : '';

      if (data) {
        const updates: { email?: string; full_name?: string; updated_at?: string } = {};
        if (data.email !== email) updates.email = email;
        if (!data.full_name && metadataName) updates.full_name = metadataName;

        if (Object.keys(updates).length > 0) {
          updates.updated_at = new Date().toISOString();
          const { data: updatedProfile, error: updateError } = await supabase
            .from('profiles')
            .update(updates)
            .eq('id', authUser.id)
            .select()
            .single();

          if (updateError) {
            throw new Error(`Impossible de mettre à jour votre profil : ${updateError.message}`);
          }
          setProfile(updatedProfile as UserProfile);
          return updatedProfile as UserProfile;
        }

        setProfile(data as UserProfile);
        return data as UserProfile;
      }

      const { data: newProfile, error: createError } = await supabase
          .from('profiles')
          .upsert({
            id: authUser.id,
            email,
            full_name: metadataName || email.split('@')[0] || 'Utilisateur',
          }, { onConflict: 'id' })
          .select()
          .single();

      if (createError) {
        throw new Error(`Impossible de créer votre profil : ${createError.message}`);
      }

      setProfile(newProfile as UserProfile);
      return newProfile as UserProfile;
    } catch (err) {
      const profileError = err instanceof Error ? err : new Error('Impossible de charger votre profil');
      setError(profileError);
      setProfile(null);
      throw profileError;
    }
  }, []);

  useEffect(() => {
    const initializeAuth = async () => {
      setLoading(true);
      try {
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        const authUser = data.session?.user ?? null;
        setUser(authUser);
        if (authUser) await fetchProfile(authUser);
        else setProfile(null);
      } catch (err) {
        console.error('Error initializing auth:', err);
        setError(err instanceof Error ? err : new Error('Impossible de charger la session'));
        setProfile(null);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    const handleAuthStateChange = (event: AuthChangeEvent, session: Session | null) => {
      console.log('Auth state changed:', event);
      setUser(session?.user ?? null);
      if (!session?.user) {
        setProfile(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      void Promise.resolve()
        .then(() => fetchProfile(session.user))
        .catch((err) => {
          console.error('Profile synchronization failed:', err);
        })
        .finally(() => setLoading(false));
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(handleAuthStateChange);

    return () => {
      subscription?.unsubscribe();
    };
  }, [fetchProfile]);

  const signIn = async (email: string, password: string) => {
    try {
      setLoading(true);
      setError(null);
      
      const { data, error } = await supabase.auth.signInWithPassword({ 
        email: email.trim().toLowerCase(),
        password 
      });
      
      if (error) throw error;
      if (!data.user) throw new Error('Le compte n’a pas pu être récupéré après la connexion.');

      setUser(data.user);
      const loadedProfile = await fetchProfile(data.user);
      setError(null);
      return { error: null, profile: loadedProfile };
    } catch (err) {
      console.error('Sign in error:', err);
      const errorMessage = err instanceof Error ? err : new Error('Erreur de connexion');
      setError(errorMessage);
      setProfile(null);
      return { error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      setLoading(true);
      setError(null);

      const normalizedEmail = email.trim().toLowerCase();
      const normalizedName = fullName.trim();
      const emailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);

      if (!normalizedName || normalizedName.length > 120 || !emailIsValid || password.length < 8) {
        throw new Error('Renseignez un nom valide, un email valide et un mot de passe de 8 caractères minimum.');
      }
      
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            full_name: normalizedName,
          },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });
      
      if (error) throw error;

      if (!data.user) {
        throw new Error('Supabase n’a pas retourné le compte créé.');
      }

      if (data.session) {
        setUser(data.user);
        await fetchProfile(data.user);
      }

      return { error: null, requiresEmailConfirmation: !data.session };
    } catch (err) {
      console.error('Sign up error:', err);
      const errorMessage = err instanceof Error ? err : new Error("Erreur lors de l'inscription");
      setError(errorMessage);
      return { error: errorMessage, requiresEmailConfirmation: false };
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      
      setUser(null);
      setProfile(null);
      
    } catch (err) {
      console.error('Sign out error:', err);
      const errorMessage = err instanceof Error ? err : new Error('Erreur lors de la déconnexion');
      setError(errorMessage);
      throw errorMessage;
    } finally {
      setLoading(false);
    }
  };

  const isAdmin = useMemo(() => {
    return profile?.role?.toLowerCase() === 'admin';
  }, [profile]);

  const isOwner = useMemo(() => {
    return profile?.role?.toLowerCase() === 'owner';
  }, [profile]);

  // Logs de débogage en développement
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      if (user) {
        console.group('User Session');
        console.log('User:', user.email);
        console.log('Profile:', profile);
        console.log('Role:', profile?.role || 'user');
        console.log('Admin:', isAdmin);
        console.log('Owner:', isOwner);
        console.groupEnd();
      } else {
        console.log('No authenticated user');
      }
      
      if (error) {
        console.error('Auth Error:', error);
      }
    }
  }, [user, profile, isAdmin, isOwner, error]);

  // Initialisation de la devise par défaut
  const defaultCurrency = {
    currency: {
      code: 'XAF',
      symbol: 'FCFA',
      name: 'Franc CFA',
      rate: 1
    },
    formatPrice: (amount: number, currencyCode?: string) => {
      // Implémentation basique de formatPrice
      // Vous pouvez la remplacer par votre logique de formatage
      return `${amount.toFixed(2)} FCFA`;
    }
  };

  const contextValue = useMemo(() => ({
    user,
    profile,
    loading,
    signIn,
    signUp,
    signOut,
    isAdmin,
    isOwner,
    currency: defaultCurrency,
  }), [user, profile, loading, isAdmin, isOwner, signIn, signUp, signOut]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth doit être utilisé à l\'intérieur d\'un AuthProvider');
  }
  return context;
};