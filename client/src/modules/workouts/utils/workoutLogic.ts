import type {
  Exercise,
  OpenWorkout,
  Routine,
  WorkoutSetRequest,
  WorkoutSide,
} from '@nee3/shared-types';

export interface LoggedSet {
  reps: number;
  loggedAt: string;
}

// The workout in progress, kept on the phone so it survives a locked screen or a reload. `cards`
// is today's Exercise for each Slot, which a swap changes for today only. `hold` and `rest` are
// the two things the bar at the bottom can show; both count from the time they began, never
// from a running counter.
export interface ActiveWorkout {
  clientId: string;
  routineId: number;
  routineName: string;
  startedAt: string;
  cards: { slotId: number; exerciseId: number }[];
  sets: Record<string, LoggedSet>;
  hold: { key: string; startedAt: string } | null;
  rest: { since: string; label: string } | null;
}

export const REST_GREEN_SECONDS = 180;

// Dashes only: the same text is the set's id on the server, which accepts letters, digits,
// dashes and underscores.
export const setKey = (exerciseId: number, setNumber: number, side: WorkoutSide): string =>
  `${exerciseId}-${setNumber}-${side}`;

export interface SetRow {
  setNumber: number;
  sides: WorkoutSide[];
}

// A one-side Exercise has a left and a right half per set; a set past the shorter side's count
// shows only the side that has it.
export const setRows = (exercise: Exercise): SetRow[] => {
  if (!exercise.oneSideAtATime) {
    return Array.from({ length: exercise.sets }, (_, i) => ({ setNumber: i + 1, sides: ['both'] }));
  }
  const total = Math.max(exercise.sets, exercise.setsRight ?? 0);
  return Array.from({ length: total }, (_, i) => {
    const sides: WorkoutSide[] = [];
    if (i + 1 <= exercise.sets) sides.push('left');
    if (i + 1 <= (exercise.setsRight ?? 0)) sides.push('right');
    return { setNumber: i + 1, sides };
  });
};

export const startWorkout = (routine: Routine, clientId: string, now: Date): ActiveWorkout => ({
  clientId,
  routineId: routine.id,
  routineName: routine.name,
  startedAt: now.toISOString(),
  cards: routine.slots.map((slot) => ({
    slotId: slot.id,
    exerciseId: slot.exerciseIds[0] as number,
  })),
  sets: {},
  hold: null,
  rest: null,
});

// A workout left open on the server and not on this phone: the cards are the routine's, with
// the sets the server holds. A swap is for today on the phone that made it, so it is not here.
export const resumeWorkout = (open: OpenWorkout, routine: Routine): ActiveWorkout => {
  const base = startWorkout(routine, open.clientId, new Date(open.startedAt));
  const sets: Record<string, LoggedSet> = Object.fromEntries(
    open.sets.map((set) => [
      setKey(set.exerciseId, set.setNumber, set.side),
      { reps: set.reps, loggedAt: set.loggedAt },
    ]),
  );
  return { ...base, sets };
};

export const swapExercise = (
  active: ActiveWorkout,
  slotId: number,
  exerciseId: number,
): ActiveWorkout => ({
  ...active,
  cards: active.cards.map((card) => (card.slotId === slotId ? { ...card, exerciseId } : card)),
  hold: null,
});

export const cancelHold = (active: ActiveWorkout): ActiveWorkout => ({ ...active, hold: null });

export const endRest = (active: ActiveWorkout): ActiveWorkout => ({ ...active, rest: null });

export interface TapResult {
  active: ActiveWorkout;
  // The outbox item for what the tap changed, null when it only started a hold.
  request: WorkoutSetRequest | null;
}

const otherSide = (side: WorkoutSide): WorkoutSide | null => {
  if (side === 'left') return 'right';
  return side === 'right' ? 'left' : null;
};

const sidesHas = (exercise: Exercise, setNumber: number, side: WorkoutSide): boolean => {
  if (side === 'both') return true;
  return setNumber <= (side === 'left' ? exercise.sets : (exercise.setsRight ?? 0));
};

// One tap on a set circle. A reps set goes empty to the top of the range, then a rep less each
// tap, then empty. A hold's first tap starts its timer and the next logs the seconds held; a
// tap on a logged hold empties it. Rest begins on the tap that logs the set - for a one-side
// set, on the second half - and any tap ends the rest before it.
export const tapSet = (
  active: ActiveWorkout,
  exercise: Exercise,
  setNumber: number,
  side: WorkoutSide,
  now: Date,
): TapResult => {
  const key = setKey(exercise.id, setNumber, side);
  const existing = active.sets[key];
  const withoutRest = { ...active, rest: null };
  let reps: number | null;
  if (exercise.kind === 'hold') {
    if (existing) {
      reps = null;
    } else if (active.hold?.key === key) {
      reps = Math.max(1, Math.round((now.getTime() - Date.parse(active.hold.startedAt)) / 1000));
    } else {
      return {
        active: { ...withoutRest, hold: { key, startedAt: now.toISOString() } },
        request: null,
      };
    }
  } else if (existing) {
    reps = existing.reps > 1 ? existing.reps - 1 : null;
  } else {
    reps = exercise.range.max;
  }

  // A change is stamped after the last one to the same set, so the server keeps the newest even
  // when two taps land in the same millisecond.
  const at = new Date(Math.max(now.getTime(), existing ? Date.parse(existing.loggedAt) + 1 : 0));
  const loggedAt = at.toISOString();
  const sets = { ...active.sets };
  if (reps === null) delete sets[key];
  else sets[key] = { reps, loggedAt };

  const partner = otherSide(side);
  const partnerWaiting =
    partner !== null &&
    sidesHas(exercise, setNumber, partner) &&
    !active.sets[setKey(exercise.id, setNumber, partner)];
  const rest =
    reps === null || partnerWaiting
      ? null
      : {
          since: loggedAt,
          label: `${exercise.name} · set ${setNumber} · ${reps} ${exercise.kind === 'hold' ? 's' : 'reps'}`,
        };

  return {
    active: { ...active, sets, hold: null, rest },
    request: {
      clientId: `${active.clientId}-${key}`.slice(-64),
      workout: {
        clientId: active.clientId,
        routineId: active.routineId,
        startedAt: active.startedAt,
      },
      exerciseId: exercise.id,
      setNumber,
      side,
      reps,
      weight: exercise.weight,
      loggedAt,
    },
  };
};

export const formatClock = (milliseconds: number): string => {
  const total = Math.max(0, Math.floor(milliseconds / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

// A set as a person reads it: "fewer reps" below the range, never a failure (ADR 0019).
export const belowRange = (exercise: Exercise, reps: number): boolean => reps < exercise.range.min;

export const makeClientId = (): string =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
