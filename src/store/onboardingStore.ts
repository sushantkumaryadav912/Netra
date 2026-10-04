import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface OnboardingState {
  hasCompletedOnboarding: boolean;
  currentIndex: number;
  setIndex: (index: number) => void;
  next: () => void;
  prev: () => void;
  complete: () => void;
  reset: () => void;
}

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      hasCompletedOnboarding: false,
      currentIndex: 0,

      setIndex: (index) => set({ currentIndex: index }),

      next: () => set((state) => ({ currentIndex: state.currentIndex + 1 })),

      prev: () => set((state) => ({ currentIndex: Math.max(0, state.currentIndex - 1) })),

      complete: () => set({ hasCompletedOnboarding: true }),

      reset: () => set({ hasCompletedOnboarding: false, currentIndex: 0 }),
    }),
    {
      name: 'netra_onboarding_storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ hasCompletedOnboarding: state.hasCompletedOnboarding }),
    }
  )
);

