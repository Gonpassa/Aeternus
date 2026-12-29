import type { ExerciseKind, WorkoutHistoryLine } from '@nee3/shared-types';

// The reps of each set as a card line reads them: "5 5 5 5 5", or for a one-side exercise
// "L 30 32 · R 31 33 34". A hold's numbers are seconds; the desktop rows pass ' s', which ends each side's seconds.
export const repsText = (sets: WorkoutHistoryLine['sets'], unit = ''): string => {
  const group = (side: 'left' | 'right') =>
    sets.filter((set) => set.side === side).map((set) => set.reps);
  const both = sets.filter((set) => set.side === 'both').map((set) => set.reps);
  const halves = (['left', 'right'] as const)
    .map((side) => ({ side, reps: group(side) }))
    .filter(({ reps }) => reps.length > 0)
    .map(({ side, reps }) => `${side === 'left' ? 'L' : 'R'} ${reps.join(' ')}${unit}`);
  return [both.length > 0 ? `${both.join(' ')}${unit}` : '', ...halves]
    .filter((part) => part !== '')
    .join(' · ');
};

// A line's sets split by the weight each was done at, in the order the weights first appear. A
// workout that kept one weight is one group.
export const weightGroups = <T extends { weight: number | null }>(
  sets: T[],
): { weight: number | null; sets: T[] }[] =>
  sets.reduce<{ weight: number | null; sets: T[] }[]>((groups, set) => {
    const group = groups.find((one) => one.weight === set.weight);
    if (group) group.sets.push(set);
    else groups.push({ weight: set.weight, sets: [set] });
    return groups;
  }, []);

// "200 lb", "70 lb each" for dumbbells and "bodyweight" for a reps-only line. A hold, or a
// deleted exercise with no weight, has none. Undefined is a set from a server older than this
// client, as after a rollback, which carries no weight at all.
export const weightText = (
  weight: number | null | undefined,
  weightIsEach = false,
  kind: ExerciseKind | null = null,
): string | null => {
  if (weight != null) return `${weight} lb${weightIsEach ? ' each' : ''}`;
  return kind === 'reps' ? 'bodyweight' : null;
};

export const dateText = (iso: string): string =>
  new Date(iso).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
