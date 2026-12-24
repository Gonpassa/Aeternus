import { and, asc, eq, inArray, max, sql } from 'drizzle-orm';
import type { ExerciseInput } from '@nee3/shared-types';
import { db } from './index';
import {
  exercises,
  routineSlotExercises,
  routineSlots,
  routines,
  type ExerciseRow,
  type RoutineRow,
  type RoutineSlotRow,
} from './schema';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const exerciseValues = (userId: number, input: Required<ExerciseInput>) => ({
  userId,
  name: input.name,
  kind: input.kind,
  sets: input.sets,
  setsRight: input.setsRight,
  oneSideAtATime: input.oneSideAtATime,
  rangeMin: input.range.min,
  rangeMax: input.range.max,
  weight: input.weight === null ? null : String(input.weight),
  weightIsEach: input.weightIsEach,
  note: input.note,
  goesUpOnItsOwn: input.goesUpOnItsOwn,
});

export const listExercises = (userId: number): Promise<ExerciseRow[]> =>
  db
    .select()
    .from(exercises)
    .where(eq(exercises.userId, userId))
    .orderBy(sql`lower(${exercises.name})`, asc(exercises.id));

export const findExercise = async (id: number, userId: number): Promise<ExerciseRow | null> => {
  const [row] = await db
    .select()
    .from(exercises)
    .where(and(eq(exercises.id, id), eq(exercises.userId, userId)));
  return row ?? null;
};

export const createExercise = async (
  userId: number,
  input: Required<ExerciseInput>,
): Promise<ExerciseRow> => {
  const [row] = await db.insert(exercises).values(exerciseValues(userId, input)).returning();
  if (!row) throw new Error('Insert did not return a row');
  return row;
};

export const updateExercise = async (
  id: number,
  userId: number,
  input: Required<ExerciseInput>,
): Promise<ExerciseRow | null> => {
  const [row] = await db
    .update(exercises)
    .set(exerciseValues(userId, input))
    .where(and(eq(exercises.id, id), eq(exercises.userId, userId)))
    .returning();
  return row ?? null;
};

export const listRoutines = (userId: number): Promise<RoutineRow[]> =>
  db
    .select()
    .from(routines)
    .where(eq(routines.userId, userId))
    .orderBy(asc(routines.position), asc(routines.id));

export const findRoutine = async (id: number, userId: number): Promise<RoutineRow | null> => {
  const [row] = await db
    .select()
    .from(routines)
    .where(and(eq(routines.id, id), eq(routines.userId, userId)));
  return row ?? null;
};

export const createRoutine = async (userId: number, name: string): Promise<RoutineRow> => {
  const [last] = await db
    .select({ value: max(routines.position) })
    .from(routines)
    .where(eq(routines.userId, userId));
  const [row] = await db
    .insert(routines)
    .values({ userId, name, position: (last?.value ?? -1) + 1 })
    .returning();
  if (!row) throw new Error('Insert did not return a row');
  return row;
};

export const renameRoutine = async (
  id: number,
  userId: number,
  name: string,
): Promise<RoutineRow | null> => {
  const [row] = await db
    .update(routines)
    .set({ name })
    .where(and(eq(routines.id, id), eq(routines.userId, userId)))
    .returning();
  return row ?? null;
};

export const deleteRoutine = async (id: number, userId: number): Promise<boolean> => {
  const rows = await db
    .delete(routines)
    .where(and(eq(routines.id, id), eq(routines.userId, userId)))
    .returning({ id: routines.id });
  return rows.length > 0;
};

// The ids must be exactly the user's routines, so an order can neither drop one nor reach
// another user's.
export const orderRoutines = async (userId: number, ids: number[]): Promise<boolean> =>
  db.transaction(async (tx) => {
    const owned = await tx
      .select({ id: routines.id })
      .from(routines)
      .where(eq(routines.userId, userId));
    if (owned.length !== ids.length || !owned.every((row) => ids.includes(row.id))) return false;
    for (const [position, id] of ids.entries()) {
      await tx.update(routines).set({ position }).where(eq(routines.id, id));
    }
    return true;
  });

export interface SlotRows {
  slots: RoutineSlotRow[];
  slotExercises: { slotId: number; exerciseId: number; position: number }[];
}

export const listSlotsByRoutines = async (routineIds: number[]): Promise<SlotRows> => {
  if (routineIds.length === 0) return { slots: [], slotExercises: [] };
  const slots = await db
    .select()
    .from(routineSlots)
    .where(inArray(routineSlots.routineId, routineIds))
    .orderBy(asc(routineSlots.position), asc(routineSlots.id));
  const slotExercises =
    slots.length === 0
      ? []
      : await db
          .select()
          .from(routineSlotExercises)
          .where(
            inArray(
              routineSlotExercises.slotId,
              slots.map((slot) => slot.id),
            ),
          )
          .orderBy(asc(routineSlotExercises.position));
  return { slots, slotExercises };
};

// Whether every id is one of the user's exercises.
export const ownsExercises = async (userId: number, ids: number[]): Promise<boolean> => {
  const rows = await db
    .select({ id: exercises.id })
    .from(exercises)
    .where(and(eq(exercises.userId, userId), inArray(exercises.id, ids)));
  return rows.length === ids.length;
};

const insertSlotExercises = async (tx: Tx, slotId: number, exerciseIds: number[]) => {
  await tx
    .insert(routineSlotExercises)
    .values(exerciseIds.map((exerciseId, position) => ({ slotId, exerciseId, position })));
};

export const createSlot = async (routineId: number, exerciseIds: number[]): Promise<number> =>
  db.transaction(async (tx) => {
    const [last] = await tx
      .select({ value: max(routineSlots.position) })
      .from(routineSlots)
      .where(eq(routineSlots.routineId, routineId));
    const [slot] = await tx
      .insert(routineSlots)
      .values({ routineId, position: (last?.value ?? -1) + 1 })
      .returning({ id: routineSlots.id });
    if (!slot) throw new Error('Insert did not return a row');
    await insertSlotExercises(tx, slot.id, exerciseIds);
    return slot.id;
  });

export const findSlot = async (
  routineId: number,
  slotId: number,
): Promise<RoutineSlotRow | null> => {
  const [row] = await db
    .select()
    .from(routineSlots)
    .where(and(eq(routineSlots.id, slotId), eq(routineSlots.routineId, routineId)));
  return row ?? null;
};

export const replaceSlotExercises = async (slotId: number, exerciseIds: number[]): Promise<void> =>
  db.transaction(async (tx) => {
    await tx.delete(routineSlotExercises).where(eq(routineSlotExercises.slotId, slotId));
    await insertSlotExercises(tx, slotId, exerciseIds);
  });

export const deleteSlot = async (slotId: number): Promise<void> => {
  await db.delete(routineSlots).where(eq(routineSlots.id, slotId));
};

export const orderSlots = async (routineId: number, ids: number[]): Promise<boolean> =>
  db.transaction(async (tx) => {
    const owned = await tx
      .select({ id: routineSlots.id })
      .from(routineSlots)
      .where(eq(routineSlots.routineId, routineId));
    if (owned.length !== ids.length || !owned.every((row) => ids.includes(row.id))) return false;
    for (const [position, id] of ids.entries()) {
      await tx.update(routineSlots).set({ position }).where(eq(routineSlots.id, id));
    }
    return true;
  });

export const countRoutines = async (userId: number): Promise<number> => {
  const rows = await db
    .select({ id: routines.id })
    .from(routines)
    .where(eq(routines.userId, userId))
    .limit(1);
  return rows.length;
};

export interface PlanFileRoutines {
  routines: { name: string; slots: Required<ExerciseInput>[][] }[];
}

// An Exercise named twice in a file, or already in the library, is one row: a plan file names
// a lift wherever it appears, and the library keeps its weight once. Everything lands or
// nothing does.
export const importPlan = async (userId: number, plan: PlanFileRoutines): Promise<void> =>
  db.transaction(async (tx) => {
    const byName = new Map<string, number>();
    for (const row of await tx.select().from(exercises).where(eq(exercises.userId, userId))) {
      byName.set(row.name.toLowerCase(), row.id);
    }
    const exerciseIdFor = async (input: Required<ExerciseInput>): Promise<number> => {
      const known = byName.get(input.name.toLowerCase());
      if (known !== undefined) return known;
      const [row] = await tx
        .insert(exercises)
        .values(exerciseValues(userId, input))
        .returning({ id: exercises.id });
      if (!row) throw new Error('Insert did not return a row');
      byName.set(input.name.toLowerCase(), row.id);
      return row.id;
    };
    const [last] = await tx
      .select({ value: max(routines.position) })
      .from(routines)
      .where(eq(routines.userId, userId));
    let position = (last?.value ?? -1) + 1;
    for (const routine of plan.routines) {
      const [created] = await tx
        .insert(routines)
        .values({ userId, name: routine.name, position })
        .returning({ id: routines.id });
      if (!created) throw new Error('Insert did not return a row');
      position += 1;
      for (const [slotPosition, options] of routine.slots.entries()) {
        const [slot] = await tx
          .insert(routineSlots)
          .values({ routineId: created.id, position: slotPosition })
          .returning({ id: routineSlots.id });
        if (!slot) throw new Error('Insert did not return a row');
        const ids: number[] = [];
        for (const option of options) {
          const id = await exerciseIdFor(option);
          if (!ids.includes(id)) ids.push(id);
        }
        await insertSlotExercises(tx, slot.id, ids);
      }
    }
  });
