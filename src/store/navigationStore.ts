import { create } from 'zustand';
import type { Location, Route } from '@/src/types';

interface NavigationState {
  selectedDestination: Location | null;
  currentRoute: Route | null;
  isNavigating: boolean;
  hasArrived: boolean;
  setDestination: (location: Location | null) => void;
  setRoute: (route: Route | null) => void;
  startNavigation: () => void;
  stopNavigation: () => void;
  setArrived: () => void;
  reset: () => void;
}

export const useNavigationStore = create<NavigationState>((set) => ({
  selectedDestination: null,
  currentRoute: null,
  isNavigating: false,
  hasArrived: false,

  setDestination: (location) => set({ selectedDestination: location }),
  setRoute: (route) => set({ currentRoute: route }),
  startNavigation: () => set({ isNavigating: true, hasArrived: false }),
  stopNavigation: () =>
    set({ isNavigating: false, hasArrived: false, currentRoute: null, selectedDestination: null }),
  setArrived: () => set({ hasArrived: true, isNavigating: false }),
  reset: () =>
    set({
      selectedDestination: null,
      currentRoute: null,
      isNavigating: false,
      hasArrived: false,
    }),
}));
