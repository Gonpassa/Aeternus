import type { ExerciseKind, WorkoutHistoryLine } from '@nee3/shared-types';

// The reps of each set as a card line reads them: "5 5 5 5 5", or for a one-side exercise
// "L 30 32 · R 31 33 34". A hold's numbers are seconds.
export const repsText = (sets: WorkoutHistoryLine['sets']): string => {
  const group = (side: 'left' | 'right') =>
    sets.filter((set) => set.side === side).map((set) => set.reps);
  const both = sets.filter((set) => set.side === 'both').map((set) => set.reps);
  const halves = (['left', 'right'] as const)
    .map((side) => ({ side, reps: group(side) }))
    .filter(({ reps }) => reps.length > 0)
    .map(({ side, reps }) => `${side === 'left' ? 'L' : 'R'} ${reps.join(' ')}`);
  return [both.join(' '), ...halves].filter((part) => part !== '').join(' · ');
};

// "200 lb", "70 lb each" for dumbbells and "bodyweight" for a reps-only line. A hold, or a
// deleted exercise with no weight, has none.
export const weightText = (
  weight: number | null,
  weightIsEach = false,
  kind: ExerciseKind | null = null,
): string | null => {
  if (weight !== null) return `${weight} lb${weightIsEach ? ' each' : ''}`;
  return kind === 'reps' ? 'bodyweight' : null;
};

export const dateText = (iso: string): string =>
  new Date(iso).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
