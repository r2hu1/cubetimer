import type { Penalty, Solve } from '@/lib/stats/average';
import { createSolve } from '@/lib/stats/average';
import { zustandStorage } from '@/store/storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface SolveStore {
  solves: Solve[];
  addSolve: (input: Pick<Solve, 'sessionId' | 'puzzle' | 'scramble' | 'time' | 'penalty'>) => void;
  setPenalty: (id: string, penalty: Penalty) => void;
  setNotes: (id: string, notes: string) => void;
  deleteSolve: (id: string) => void;
  deleteSolvesForSession: (sessionId: string) => void;
}

export const useSolveStore = create<SolveStore>()(
  persist(
    (set) => ({
      solves: [],

      addSolve: (input) =>
        set((state) => ({
          solves: [...state.solves, createSolve(input)],
        })),

      setPenalty: (id, penalty) =>
        set((state) => ({
          solves: state.solves.map((s) => (s.id === id ? { ...s, penalty } : s)),
        })),

      setNotes: (id, notes) =>
        set((state) => ({
          solves: state.solves.map((s) => (s.id === id ? { ...s, notes } : s)),
        })),

      deleteSolve: (id) =>
        set((state) => ({ solves: state.solves.filter((s) => s.id !== id) })),

      deleteSolvesForSession: (sessionId) =>
        set((state) => ({ solves: state.solves.filter((s) => s.sessionId !== sessionId) })),
    }),
    {
      name: 'cubetimer-solves',
      storage: createJSONStorage(() => zustandStorage),
    }
  )
);