import { zustandStorage } from '@/store/storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type PuzzleKey = '2x2' | '3x3' | '4x4' | '5x5' | '6x6' | '7x7' | '3x3OH';

export const DEFAULT_PUZZLE: PuzzleKey = '3x3';

export interface SessionSettings {
  inspectionEnabled: boolean;
  inspectionSeconds: number;
  holdDelayMs: number;
  vibrationEnabled: boolean;
}

export type AppearanceTheme = 'system' | 'light' | 'dark';

export interface Session {
  id: string;
  name: string;
  puzzle: PuzzleKey;
  createdAt: number;
  settings: SessionSettings;
}

interface SessionStore {
  sessions: Session[];
  activeSessionId: string;
  theme: AppearanceTheme;
  createSession: (name?: string, puzzle?: PuzzleKey) => string;
  renameSession: (id: string, name: string) => void;
  deleteSession: (id: string) => void;
  setActiveSession: (id: string) => void;
  setSessionPuzzle: (id: string, puzzle: PuzzleKey) => void;
  updateSessionSettings: (id: string, patch: Partial<SessionSettings>) => void;
  setTheme: (theme: AppearanceTheme) => void;
}

export const DEFAULT_SESSION_SETTINGS: SessionSettings = {
  inspectionEnabled: true,
  inspectionSeconds: 15,
  holdDelayMs: 300,
  vibrationEnabled: true,
};

export function createSessionRecord(name = '3x3 Practice', puzzle: PuzzleKey = DEFAULT_PUZZLE): Session {
  return {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    name,
    puzzle,
    createdAt: Date.now(),
    settings: DEFAULT_SESSION_SETTINGS,
  };
}

const DEFAULT_SESSION = createSessionRecord();

export const useSessionStore = create<SessionStore>()(
  persist(
    (set) => ({
      sessions: [DEFAULT_SESSION],
      activeSessionId: DEFAULT_SESSION.id,
      theme: 'system',

      createSession: (name?: string, puzzle: PuzzleKey = DEFAULT_PUZZLE) => {
        const session = createSessionRecord(name ?? `Session ${Math.floor(Math.random() * 1000)}`, puzzle);
        set((state) => ({
          sessions: [...state.sessions, session],
          activeSessionId: session.id,
        }));
        return session.id;
      },

      renameSession: (id, name) =>
        set((state) => ({
          sessions: state.sessions.map((s) => (s.id === id ? { ...s, name } : s)),
        })),

      deleteSession: (id) =>
        set((state) => {
          const nextSessions = state.sessions.filter((s) => s.id !== id);
          if (nextSessions.length === 0) {
            nextSessions.push(createSessionRecord());
          }
          return {
            sessions: nextSessions,
            activeSessionId:
              state.activeSessionId === id ? nextSessions[0].id : state.activeSessionId,
          };
        }),

      setActiveSession: (id) => set({ activeSessionId: id }),

      setSessionPuzzle: (id, puzzle) =>
        set((state) => ({
          sessions: state.sessions.map((s) => (s.id === id ? { ...s, puzzle } : s)),
        })),

      updateSessionSettings: (id, patch) =>
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id === id ? { ...s, settings: { ...s.settings, ...patch } } : s
          ),
        })),

      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'cubetimer-sessions',
      storage: createJSONStorage(() => zustandStorage),
      version: 1,
      migrate: (persistedState) => {
        const state = persistedState as { sessions?: Session[] };
        if (!state.sessions) {
          return persistedState;
        }
        return {
          ...state,
          sessions: state.sessions.map((s) => {
            const old = s.settings as SessionSettings & { soundEnabled?: boolean };
            if ('soundEnabled' in old) {
              const { soundEnabled, ...rest } = old;
              return { ...s, settings: { ...rest, vibrationEnabled: Boolean(soundEnabled) } };
            }
            return s;
          }),
        };
      },
    }
  )
);