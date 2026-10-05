import { create } from 'zustand';
import type { User, RoutePreference } from '@/src/types';
import {
  registerUser,
  signInUser,
  signOutUser,
  resetPassword,
  onAuthChange,
  updateUserProfile as updateProfileInDb,
  updateUserPreferences as updatePrefsInDb,
} from '@/src/services/authService';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitializing: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  clearError: () => void;
  updateProfile: (updates: Partial<User>) => void;
  updatePreferences: (updates: Partial<User['preferences']>) => void;
  setUser: (user: User | null) => void;
  initAuth: () => () => void;
}

import { normalizeImageUrl } from '@/src/utils/imageUtils';

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isInitializing: true,
  error: null,

  signIn: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const user = await signInUser(email, password);
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (e) {
      set({ isLoading: false, error: friendlyError(e) });
    }
  },

  signUp: async (name, email, password) => {
    set({ isLoading: true, error: null });
    try {
      const user = await registerUser(name, email, password);
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (e) {
      set({ isLoading: false, error: friendlyError(e) });
    }
  },

  signInWithGoogle: async () => {
    set({ isLoading: true, error: null });
    try {
      set({ isLoading: false, error: 'Google Sign-In requires a development build with native code. Use email/password for now.' });
    } catch (e) {
      set({ isLoading: false, error: friendlyError(e) });
    }
  },

  signOut: async () => {
    set({ isLoading: true });
    try {
      await signOutUser();
      set({ user: null, isAuthenticated: false, isLoading: false, error: null });
    } catch (e) {
      set({ isLoading: false, error: friendlyError(e) });
    }
  },

  resetPassword: async (email) => {
    set({ isLoading: true, error: null });
    try {
      await resetPassword(email);
      set({ isLoading: false });
    } catch (e) {
      set({ isLoading: false, error: friendlyError(e) });
    }
  },

  clearError: () => set({ error: null }),

  updateProfile: (updates) => {
    const current = get().user;
    if (!current) return;
    const finalUpdates = { ...updates };
    if (finalUpdates.photoURL) {
      finalUpdates.photoURL = normalizeImageUrl(finalUpdates.photoURL);
    }
    set({ user: { ...current, ...finalUpdates } });
    updateProfileInDb(current.uid, finalUpdates).catch(() => {});
  },

  updatePreferences: (updates) => {
    const current = get().user;
    if (!current) return;
    const newPrefs = { ...current.preferences, ...updates };
    set({ user: { ...current, preferences: newPrefs } });
    updatePrefsInDb(current.uid, updates).catch(() => {});
  },

  setUser: (user) => {
    set({ user, isAuthenticated: !!user, isInitializing: false });
  },

  initAuth: () => {
    const unsubscribe = onAuthChange((user) => {
      set({ user, isAuthenticated: !!user, isInitializing: false });
    });
    return unsubscribe;
  },
}));

function friendlyError(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  const map: Record<string, string> = {
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/wrong-password': 'Incorrect password. Please try again.',
    'auth/invalid-credential': 'Invalid email or password.',
    'auth/email-already-in-use': 'An account with this email already exists.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/network-request-failed': 'Network error. Check your connection and try again.',
    'auth/too-many-requests': 'Too many attempts. Please try again later.',
  };
  return map[code] ?? 'Something went wrong. Please try again.';
}
