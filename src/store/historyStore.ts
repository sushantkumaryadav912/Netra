import { create } from 'zustand';
import type { HistoryEntry } from '@/src/types';

interface HistoryState {
  entries: HistoryEntry[];
  addEntry: (entry: Omit<HistoryEntry, 'id' | 'timestamp'>) => void;
  clearHistory: () => void;
}

export const useHistoryStore = create<HistoryState>((set) => ({
  entries: [
    {
      id: '1',
      destinationId: 'C404',
      destinationName: 'Classroom C404',
      destinationType: 'classroom',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      distance: 32.4,
      duration: 41,
    },
    {
      id: '2',
      destinationId: 'CSE-LAB-3',
      destinationName: 'CSE Lab 3',
      destinationType: 'lab',
      timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      distance: 45.2,
      duration: 55,
    },
    {
      id: '3',
      destinationId: 'LIB-4F',
      destinationName: 'Library Reading Hall',
      destinationType: 'library',
      timestamp: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
      distance: 58.0,
      duration: 72,
    },
    {
      id: '4',
      destinationId: 'C402',
      destinationName: 'Classroom C402',
      destinationType: 'classroom',
      timestamp: new Date(Date.now() - 28 * 60 * 60 * 1000).toISOString(),
      distance: 20.1,
      duration: 25,
    },
  ],

  addEntry: (entry) => {
    set((state) => ({
      entries: [
        {
          ...entry,
          id: `h_${Date.now()}`,
          timestamp: new Date().toISOString(),
        },
        ...state.entries,
      ],
    }));
  },

  clearHistory: () => set({ entries: [] }),
}));
