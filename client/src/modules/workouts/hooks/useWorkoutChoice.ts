import { useNavigate } from '@tanstack/react-router';
import type { Routine, WorkoutPlan } from '@nee3/shared-types';
import { useDiscardWorkout, useWorkoutState } from '../api/logHooks.ts';
import { useWorkoutPlan } from '../api/workoutHooks.ts';
import { dropWorkoutSets } from '../utils/outbox.ts';
import { useActiveWorkout, writeActive } from '../utils/activeWorkoutStore.ts';
import { makeClientId, resumeWorkout, startWorkout } from '../utils/workoutLogic.ts';

export interface WorkoutChoice {
  // The routine to put first: the one left open, else the next in turn.
  routine: Routine | null;
  resuming: boolean;
  others: Routine[];
  start: () => void;
}

// What Workouts offers: Resume for a workout left open on this phone or the server, else Start
// on the next routine in turn, with every other routine startable below it. Shared by the
// Workouts page and the home card so both say the same thing.
export const useWorkoutChoice = (): {
  loading: boolean;
  plan: WorkoutPlan | undefined;
  choice: WorkoutChoice | null;
  startRoutine: (routine: Routine) => void;
  // Whether starting a routine would leave a workout behind, and the way to start it anyway.
  openRoutine: Routine | null;
  replaceOpen: {
    run: (routine: Routine) => void;
    loading: boolean;
    failed: boolean;
    reset: () => void;
  };
} => {
  const plan = useWorkoutPlan();
  const state = useWorkoutState();
  const active = useActiveWorkout();
  const navigate = useNavigate();
  const discard = useDiscardWorkout();
  const loading = plan.isPending || state.isPending;
  const routines = plan.data?.routines ?? [];
  const begin = () => navigate({ to: '/workouts/workout' });
  const startRoutine = (routine: Routine) => {
    writeActive(startWorkout(routine, makeClientId(), new Date()));
    begin();
  };
  const open = state.data?.open ?? null;
  const openRoutine = routines.find((routine) => routine.id === open?.routineId) ?? null;
  const activeRoutine = active ? routines.find((routine) => routine.id === active.routineId) : null;
  const next =
    routines.find((routine) => routine.id === state.data?.nextRoutineId) ?? routines[0] ?? null;
  const resumable = activeRoutine ?? openRoutine;
  // A failed discard keeps the open workout until it goes through, so the next one never meets
  // a workout left behind.
  const replaceOpen = {
    run: (target: Routine) => {
      const leftClientId = active?.clientId ?? open?.clientId;
      if (!leftClientId) return startRoutine(target);
      return discard.mutate(leftClientId, {
        onSuccess: () => {
          dropWorkoutSets(leftClientId);
          startRoutine(target);
        },
      });
    },
    loading: discard.isPending,
    failed: discard.isError,
    reset: discard.reset,
  };
  const routine = resumable ?? next;
  if (loading || !routine)
    return {
      loading,
      plan: plan.data,
      choice: null,
      startRoutine,
      openRoutine: resumable,
      replaceOpen,
    };
  return {
    loading,
    plan: plan.data,
    startRoutine,
    openRoutine: resumable,
    replaceOpen,
    choice: {
      routine,
      resuming: Boolean(resumable),
      others: routines.filter((other) => other.id !== routine.id),
      start: () => {
        if (resumable) {
          if (!active && open) writeActive(resumeWorkout(open, resumable));
          begin();
        } else {
          startRoutine(routine);
        }
      },
    },
  };
};
