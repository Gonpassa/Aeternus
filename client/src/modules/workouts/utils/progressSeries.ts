import type { Exercise, ExerciseProgressEntry, WorkoutSide } from '@nee3/shared-types';

export type ProgressChoice = 'weight' | 'e1rm';

// How a point's number reads: pounds, pounds in each hand, reps or seconds of a hold.
export type ProgressUnit = 'lb' | 'lb each' | 'reps' | 's';

export interface ProgressPoint {
  clientId: string;
  startedAt: string;
  value: number;
  sets: ExerciseProgressEntry['sets'];
}

export interface ProgressSeries {
  side: WorkoutSide;
  points: ProgressPoint[];
}

export interface Progress {
  series: ProgressSeries[];
  unit: ProgressUnit;
  // The plan's weight after the last finished workout; only for a weight line.
  next: number | null;
  // Only for a weight line.
  target: number | null;
}

type Shape = Pick<Exercise, 'kind' | 'oneSideAtATime' | 'weight' | 'weightIsEach' | 'targetWeight'>;

const SIDES: WorkoutSide[] = ['both', 'left', 'right'];

const oneRepMax = (weight: number, reps: number) => Math.round(weight * (1 + reps / 30) * 10) / 10;

// One point per finished workout, as the Progress card draws them. A lift draws one line from
// its heaviest weight, or from its best set's estimated one-rep max, whichever side it was done
// on; reps and holds draw their best set, one line for each side of a one-side exercise. A
// workout with nothing to measure, such as a lift logged with no weight, leaves no point.
export const buildProgress = (
  exercise: Shape,
  entries: ExerciseProgressEntry[],
  choice: ProgressChoice = 'weight',
): Progress => {
  const lifts = exercise.kind === 'weight and reps';
  const measure = (sets: ExerciseProgressEntry['sets']): number | null => {
    if (sets.length === 0) return null;
    if (!lifts) return Math.max(...sets.map((set) => set.reps));
    const weighted = sets.filter((set) => set.weight !== null);
    if (weighted.length === 0) return null;
    return choice === 'e1rm'
      ? Math.max(...weighted.map((set) => oneRepMax(set.weight as number, set.reps)))
      : Math.max(...weighted.map((set) => set.weight as number));
  };

  const seriesOf = (side: WorkoutSide): ProgressSeries => ({
    side,
    points: entries.flatMap((entry) => {
      const sets = lifts ? entry.sets : entry.sets.filter((set) => set.side === side);
      const value = measure(sets);
      return value === null
        ? []
        : [{ clientId: entry.clientId, startedAt: entry.startedAt, value, sets }];
    }),
  });
  const series = (lifts ? (['both'] as const) : SIDES)
    .map(seriesOf)
    .filter((one) => one.points.length > 0);

  const weightLine = lifts && choice === 'weight';
  const timedOrReps: ProgressUnit = exercise.kind === 'hold' ? 's' : 'reps';
  const poundsUnit: ProgressUnit = exercise.weightIsEach ? 'lb each' : 'lb';
  return {
    series,
    unit: lifts ? poundsUnit : timedOrReps,
    next: weightLine ? exercise.weight : null,
    target: weightLine ? exercise.targetWeight : null,
  };
};

export const valueText = (value: number, unit: ProgressUnit): string =>
  unit === 's' ? `${value} s` : `${value} ${unit}`;

const SIDE_NAMES: Record<WorkoutSide, string> = { both: '', left: 'Left', right: 'Right' };

export const sideName = (side: WorkoutSide): string => SIDE_NAMES[side];

// What a screen reader hears for the graph: each line's start and now, then next.
export const describeProgress = (progress: Progress, noun: string): string => {
  const parts = progress.series.map(({ side, points }) => {
    const first = points[0];
    const last = points[points.length - 1];
    const name = sideName(side);
    return `${name ? `${name} ` : ''}started ${valueText((first as ProgressPoint).value, progress.unit)}, now ${valueText((last as ProgressPoint).value, progress.unit)}`;
  });
  if (progress.next !== null) parts.push(`next ${valueText(progress.next, progress.unit)}`);
  return `${noun}: ${parts.join('; ')}`;
};

const SIDE_LETTERS: Record<WorkoutSide, string> = { both: '', left: 'L ', right: 'R ' };

// Where a routine's graph card says an exercise started and is now: "165 → 200 lb",
// "Best set 5 → 9 reps", "L 18 → 30 s · R 20 → 30 s".
export const startedNowText = (progress: Progress): string => {
  const lines = progress.series.map(({ side, points }) => {
    const first = (points[0] as ProgressPoint).value;
    const last = (points[points.length - 1] as ProgressPoint).value;
    return `${SIDE_LETTERS[side]}${first} → ${last} ${progress.unit}`;
  });
  const joined = lines.join(' · ');
  return progress.unit === 'reps' ? `Best set ${joined}` : joined;
};
