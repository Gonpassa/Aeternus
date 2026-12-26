import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import axios, { isAxiosError } from 'axios';
import type {
  FinishWorkoutRequest,
  WorkoutPlan,
  WorkoutPlanResponse,
  WorkoutSetRequest,
  WorkoutStateResponse,
  WorkoutSummaryResponse,
} from '@nee3/shared-types';
import { apiClient } from '../../../api/client.ts';
import { endpoints } from '../../../api/endpoints.ts';
import {
  flushOutbox,
  isRetryable,
  pendingSets,
  restoreSets,
  takeWorkoutSets,
  whenFlushIdle,
} from '../utils/outbox.ts';
import { pendingWeights, settleWeight } from '../utils/weightOutbox.ts';
import { workoutKeys } from './workoutHooks.ts';
import { workoutHistoryKeys } from './historyHooks.ts';

export const workoutLogKeys = {
  state: ['workouts', 'state'] as const,
  summary: (clientId: string) => ['workouts', 'summary', clientId] as const,
};

export const useWorkoutState = () =>
  useQuery<WorkoutStateResponse>({
    queryKey: workoutLogKeys.state,
    queryFn: async () => {
      const { data } = await apiClient.get<WorkoutStateResponse>(endpoints.workoutState);
      return data;
    },
  });

// A request with no signal is expected in a gym, so sets and the summary use a client without
// the app's "Something went wrong" toast.
const outboxClient = axios.create({ baseURL: '/api', withCredentials: true });

const sendSet = async (item: WorkoutSetRequest): Promise<void> => {
  await outboxClient.put(endpoints.workoutSets, item);
};

const statusOf = (error: unknown): number | undefined =>
  isAxiosError(error) ? error.response?.status : undefined;

export const flushWorkoutSets = (): Promise<void> => flushOutbox(sendSet, statusOf);

let sendingWeights: Promise<void> | null = null;

const sendWeights = async (queryClient: QueryClient): Promise<void> => {
  const [first] = Object.entries(pendingWeights());
  if (!first) return;
  const exerciseId = Number(first[0]);
  const weight = first[1];
  const plan = queryClient.getQueryData<WorkoutPlan>(workoutKeys.plan);
  // A weight already saved from another place wins: the typed one was only a first weight.
  const saved = plan?.exercises.find((exercise) => exercise.id === exerciseId)?.weight ?? null;
  if (saved === null) {
    try {
      const { data } = await outboxClient.patch<WorkoutPlanResponse>(
        endpoints.workoutExercise(exerciseId),
        { weight },
      );
      queryClient.setQueryData(workoutKeys.plan, data.plan);
    } catch (error) {
      if (isRetryable(statusOf(error))) return;
    }
  }
  settleWeight(exerciseId, weight);
  await sendWeights(queryClient);
};

// Sends the first weights typed with no signal, one at a time. A refusal that would be repeated
// forever (the exercise was deleted) drops the weight; no answer keeps it for the next try.
export const flushWorkoutWeights = (queryClient: QueryClient): Promise<void> => {
  if (!sendingWeights) {
    sendingWeights = sendWeights(queryClient).finally(() => {
      sendingWeights = null;
    });
  }
  return sendingWeights;
};

// Waiting sets and weights are sent when the page opens, when the phone gets signal back and
// when the app comes back on screen.
export const useOutboxSync = (): void => {
  const queryClient = useQueryClient();
  useEffect(() => {
    const flush = () => {
      flushWorkoutWeights(queryClient);
      flushWorkoutSets();
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') flush();
    };
    flush();
    window.addEventListener('online', flush);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', flush);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [queryClient]);
};

export const useWorkoutSummary = (clientId: string, enabled: boolean) => {
  const queryClient = useQueryClient();
  return useQuery<WorkoutSummaryResponse>({
    queryKey: workoutLogKeys.summary(clientId),
    enabled,
    gcTime: 0,
    retry: false,
    queryFn: async () => {
      await Promise.all([flushWorkoutSets(), flushWorkoutWeights(queryClient)]);
      // A set or first weight still waiting on the phone means the server cannot see everything
      // yet, so the weight rule must not run: treat it as no signal.
      if (
        Object.keys(pendingWeights()).length ||
        pendingSets().some((item) => item.workout.clientId === clientId)
      ) {
        throw new Error('Sets of this workout are still waiting to be sent');
      }
      try {
        const { data } = await outboxClient.get<WorkoutSummaryResponse>(
          endpoints.workoutSummary(clientId),
        );
        return data;
      } catch (error) {
        // The server creates a workout with its first set, so none yet means no sets logged.
        if (statusOf(error) === 404) return { lines: [] };
        throw error;
      }
    },
  });
};

export const useFinishWorkout = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ clientId, ...body }: FinishWorkoutRequest & { clientId: string }) => {
      const { data } = await apiClient.post<WorkoutSummaryResponse>(
        endpoints.workoutFinish(clientId),
        body,
      );
      return data;
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: workoutLogKeys.state }),
        queryClient.invalidateQueries({ queryKey: workoutKeys.plan }),
        queryClient.invalidateQueries({ queryKey: workoutHistoryKeys.all }),
      ]),
  });
};

export const useDiscardWorkout = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (clientId: string) => {
      // The sets leave the outbox first and the flush now running is awaited, or a send that is
      // out when the delete lands would make the server open the workout again.
      const taken = takeWorkoutSets(clientId);
      await whenFlushIdle();
      try {
        await outboxClient.delete(endpoints.workoutSession(clientId));
      } catch (error) {
        // The server hears of a workout with its first set, so none yet means nothing to delete.
        if (statusOf(error) !== 404) {
          restoreSets(taken);
          throw error;
        }
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: workoutLogKeys.state }),
  });
};
