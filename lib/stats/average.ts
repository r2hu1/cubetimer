import { generateId } from '@/lib/id';

export const PUZZLES = ['3x3', '2x2', '4x4', '5x5', '6x6', '7x7', '3x3OH'] as const;

export type PuzzleKey = (typeof PUZZLES)[number];

export type Penalty = 'none' | 'plus2' | 'dnf';

export interface Solve {
  id: string;
  sessionId: string;
  puzzle: PuzzleKey;
  scramble: string;
  time: number;
  startedAt: number;
  penalty: Penalty;
  notes?: string;
}

export const PLUS_TWO_MS = 2000;

export function createSolve(
  input: Pick<Solve, 'sessionId' | 'puzzle' | 'scramble' | 'time'> & {
    penalty?: Penalty;
  }
): Solve {
  return {
    ...input,
    id: generateId(),
    penalty: input.penalty ?? 'none',
    startedAt: Date.now(),
  };
}

export function adjustedTime(solve: Solve): number | null {
  if (solve.penalty === 'dnf') {
    return null;
  }
  return solve.time + (solve.penalty === 'plus2' ? PLUS_TWO_MS : 0);
}

export type AverageResult =
  | { status: 'empty' }
  | { status: 'dnf' }
  | { status: 'value'; value: number };

export function bestSingle(solves: Solve[]): AverageResult {
  const effective = solves
    .map(adjustedTime)
    .filter((t): t is number => t !== null);
  if (effective.length === 0) {
    return { status: 'empty' };
  }
  return { status: 'value', value: Math.min(...effective) };
}

/**
 * WCA trimmed average over the last `window` solves:
 * - drop `ceil(windowSize * 0.05)` best and worst results (ceil(0.6) = 1 for n = 5 and n = 12)
 * - DNF: if a DNF survives trimming the average is DNF; if it is trimmed away it does not count
 */
export function calculateAverage(solves: Solve[], windowSize: number): AverageResult {
  if (solves.length < windowSize) {
    return { status: 'empty' };
  }

  const window = solves.slice(-windowSize).map(adjustedTime);
  const trimCount = Math.max(1, Math.ceil(windowSize * 0.05));
  const working = [...window].sort((a, b) => (a ?? Infinity) - (b ?? Infinity));
  const counting = working.slice(trimCount, working.length - trimCount);

  if (counting.some((t) => t === null)) {
    return { status: 'dnf' };
  }

  const sum = counting.reduce<number>((acc, t) => acc + (t ?? 0), 0);
  return { status: 'value', value: sum / counting.length };
}

export function formatTime(ms: number | null): string {
  if (ms === null) {
    return 'DNF';
  }
  const totalCs = Math.round(ms / 10);
  const cs = totalCs % 100;
  const totalSeconds = Math.floor(totalCs / 100);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);

  const csSection = `.${String(cs).padStart(2, '0')}`;
  const sSection = String(seconds).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${sSection}${csSection}`;
  }
  if (minutes > 0) {
    return `${minutes}:${sSection}${csSection}`;
  }
  return `${seconds}${csSection}`;
}

export function formatTimestamp(timestampMs: number): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestampMs));
}