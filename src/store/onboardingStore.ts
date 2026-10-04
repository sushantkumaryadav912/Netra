import { create } from 'zustand';

interface OnboardingState {
  hasCompletedOnboarding: boolean;
  currentIndex: number;
  setIndex: (index: number) => void;
  next: () => void;
  prev: () => void;
  complete: () => void;
  reset: () => void;
}

const ONBOARDING_KEY = 'netra_onboarding_complete';

function loadFromStorage(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(ONBOARDING_KEY) === 'true';
  } catch {
    return false;
  }
}

function saveToStorage(value: boolean) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ONBOARDING_KEY, value ? 'true' : 'false');
    }
  } catch {
    // ignore
  }
}

export const useOnboardingStore = create<OnboardingState>((set) => ({
  hasCompletedOnboarding: loadFromStorage(),
  currentIndex: 0,

  setIndex: (index) => set({ currentIndex: index }),

  next: () => set((state) => ({ currentIndex: state.currentIndex + 1 })),

  prev: () => set((state) => ({ currentIndex: Math.max(0, state.currentIndex - 1) })),

  complete: () => {
    saveToStorage(true);
    set({ hasCompletedOnboarding: true });
  },

  reset: () => {
    saveToStorage(false);
    set({ hasCompletedOnboarding: false, currentIndex: 0 });
  },
}));
