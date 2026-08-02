import type { PuzzleKey } from '@/lib/stats/average';

const FACES = ['U', 'D', 'L', 'R', 'F', 'B'] as const;
const MODIFIERS = ['', "'", '2'] as const;

const OPPOSITE: Record<(typeof FACES)[number], (typeof FACES)[number]> = {
  U: 'D',
  D: 'U',
  L: 'R',
  R: 'L',
  F: 'B',
  B: 'F',
};

const SCRAMBLE_LENGTHS: Record<PuzzleKey, number> = {
  '2x2': 20,
  '3x3': 20,
  '3x3OH': 20,
  '4x4': 40,
  '5x5': 50,
  '6x6': 60,
  '7x7': 70,
};

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateScramble(puzzle: PuzzleKey = '3x3'): string {
  const moveCount = SCRAMBLE_LENGTHS[puzzle] ?? 20;
  const faces = puzzle === '2x2' ? FACES.filter((f) => f !== 'D' && f !== 'B') : FACES;
  const moves: string[] = [];
  let last = -1;

  for (let i = 0; i < moveCount; i++) {
    let face: number;
    do {
      face = Math.floor(Math.random() * faces.length);
      const faceName = faces[face];
      const lastName = last >= 0 ? faces[last] : null;
      const sameAxis = lastName !== null && (faceName === lastName || OPPOSITE[faceName] === lastName);
      if (!sameAxis) break;
    } while (true);

    moves.push(`${faces[face]}${pick(MODIFIERS)}`);
    last = face;
  }

  return moves.join(' ');
}