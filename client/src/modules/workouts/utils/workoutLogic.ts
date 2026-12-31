import type {
  Exercise,
  OpenWorkout,
  Routine,
  WorkoutSetRequest,
  WorkoutSide,
} from '@nee3/shared-types';

export interface LoggedSet {
  reps: number;
  // The weight this set was done at; a workout stored before weights were kept reads as null.
  weight?: number | null;
  loggedAt: string;
}

// The workout in progress, kept on the phone so it survives a locked screen or a reload. `cards`
// is today's Exercise for each Slot, which a swap changes for today only. A card added for today
// has `added` and a negative slotId, so it never collides with a Slot's id. `hold` and `rest` are
// the two things the bar at the bottom can show; both count from the time they began, never
// from a running counter.
export interface ActiveWorkout {
  clientId: string;
  routineId: number;
  routineName: string;
  startedAt: string;
  cards: { slotId: number; exerciseId: number; added?: true }[];
  sets: Record<string, LoggedSet>;
  // Today's weight by exercise id, set from the weight button; a lift not in it is done at the
  // plan's weight. A workout stored before weights were kept has none.
  weights?: Record<number, number>;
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

const SIDE_ORDER: Record<WorkoutSide, number> = { both: 0, left: 1, right: 2 };

// The weight a lift is done at now: the one picked today, else the plan's. Only a weight and
// reps lift has one.
export const todayWeight = (active: ActiveWorkout, exercise: Exercise): number | null =>
  exercise.kind === 'weight and reps'
    ? (active.weights?.[exercise.id] ?? exercise.weight)
    : exercise.weight;

export const setTodayWeight = (
  active: ActiveWorkout,
  exerciseId: number,
  weight: number,
): ActiveWorkout => ({ ...active, weights: { ...active.weights, [exerciseId]: weight } });

export const startWorkout = (routine: Routine, clientId: string, now: Date): ActiveWorkout => ({
  clientId,
  routineId: routine.id,
  routineName: routine.name,
  startedAt: now.toISOString(),
  cards: routine.slots.map((slot) => ({
    slotId: slot.id,
    exerciseId: slot.exerciseId,
  })),
  sets: {},
  weights: {},
  hold: null,
  rest: null,
});

// A card at the bottom for today only; the routine and plan never change.
export const addExercise = (active: ActiveWorkout, exerciseId: number): ActiveWorkout => {
  const lowest = Math.min(0, ...active.cards.map((card) => card.slotId));
  return { ...active, cards: [...active.cards, { slotId: lowest - 1, exerciseId, added: true }] };
};

// A workout left open on the server and not on this phone: the cards are the routine's, with
// the sets the server holds. A swap is for today on the phone that made it, so it is not here;
// an exercise with sets and no card gets an added card so its sets are never hidden.
export const resumeWorkout = (open: OpenWorkout, routine: Routine): ActiveWorkout => {
  const base = startWorkout(routine, open.clientId, new Date(open.startedAt));
  const sets: Record<string, LoggedSet> = Object.fromEntries(
    open.sets.map((set) => [
      setKey(set.exerciseId, set.setNumber, set.side),
      { reps: set.reps, weight: set.weight, loggedAt: set.loggedAt },
    ]),
  );
  // Today's weight is the lift's last set in set order, as Finish reads it.
  const weights: Record<number, number> = {};
  [...open.sets]
    .sort((a, b) => a.setNumber - b.setNumber || SIDE_ORDER[a.side] - SIDE_ORDER[b.side])
    .forEach((set) => {
      if (set.weight !== null) weights[set.exerciseId] = set.weight;
    });
  const shown = new Set(base.cards.map((card) => card.exerciseId));
  let next = base;
  open.sets.forEach((set) => {
    if (shown.has(set.exerciseId)) return;
    shown.add(set.exerciseId);
    next = addExercise(next, set.exerciseId);
  });
  return { ...next, sets, weights };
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

// A hold running on the removed card's exercise ends with it, as a swap ends it.
export const removeCard = (active: ActiveWorkout, slotId: number): ActiveWorkout => {
  const removed = active.cards.find((card) => card.slotId === slotId);
  const holdIsRemoved =
    removed !== undefined && active.hold?.key.startsWith(`${removed.exerciseId}-`);
  return {
    ...active,
    cards: active.cards.filter((card) => card.slotId !== slotId),
    hold: holdIsRemoved ? null : active.hold,
  };
};

export const hasLoggedSet = (active: ActiveWorkout, exerciseId: number): boolean =>
  Object.keys(active.sets).some((key) => key.startsWith(`${exerciseId}-`));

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

// Writes one set, or one half, as a tap or an edit would. A change is stamped after the last one
// to the same set, so the server keeps the newest even when two changes land in the same
// millisecond. A tap starts the rest again; an edit of a set already logged leaves the rest
// running and only corrects its label when the rest is that set's.
const writeSet = (
  active: ActiveWorkout,
  exercise: Exercise,
  setNumber: number,
  side: WorkoutSide,
  reps: number | null,
  weight: number | null,
  now: Date,
  isTap: boolean,
): TapResult => {
  const key = setKey(exercise.id, setNumber, side);
  const existing = active.sets[key];
  const at = new Date(Math.max(now.getTime(), existing ? Date.parse(existing.loggedAt) + 1 : 0));
  const loggedAt = at.toISOString();
  const sets = { ...active.sets };
  if (reps === null) delete sets[key];
  else sets[key] = { reps, weight, loggedAt };

  const partner = otherSide(side);
  const partnerWaiting =
    partner !== null &&
    sidesHas(exercise, setNumber, partner) &&
    !active.sets[setKey(exercise.id, setNumber, partner)];
  const labelStart = `${exercise.name} · set ${setNumber} · `;
  const unit = exercise.kind === 'hold' ? 's' : 'reps';
  let { rest } = active;
  if (isTap || !existing) {
    rest =
      reps === null || partnerWaiting
        ? null
        : { since: loggedAt, label: `${labelStart}${reps} ${unit}` };
  } else if (rest?.label.startsWith(labelStart)) {
    rest = reps === null ? null : { ...rest, label: `${labelStart}${reps} ${unit}` };
  }

  return {
    active: { ...active, sets, hold: isTap || active.hold?.key === key ? null : active.hold, rest },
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
      weight,
      loggedAt,
    },
  };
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

  return writeSet(
    active,
    exercise,
    setNumber,
    side,
    reps,
    existing?.weight ?? todayWeight(active, exercise),
    now,
    true,
  );
};

// The editor's save: this set's reps (seconds for a hold) and, for a weight and reps lift, its
// own weight, with null reps emptying it. Today's weight is not changed.
export const editSet = (
  active: ActiveWorkout,
  exercise: Exercise,
  setNumber: number,
  side: WorkoutSide,
  reps: number | null,
  weight: number | null,
  now: Date,
): TapResult => writeSet(active, exercise, setNumber, side, reps, weight, now, false);

export const formatClock = (milliseconds: number): string => {
  const total = Math.max(0, Math.floor(milliseconds / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

// A set as a person reads it: "fewer reps" below the range, never a failure (ADR 0019).
export const belowRange = (exercise: Exercise, reps: number): boolean => reps < exercise.range.min;

export const makeClientId = (): string =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
