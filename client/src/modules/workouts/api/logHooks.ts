import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios, { isAxiosError } from 'axios';
import type {
  FinishWorkoutRequest,
  WorkoutSetRequest,
  WorkoutStateResponse,
  WorkoutSummaryResponse,
} from '@nee3/shared-types';
import { apiClient } from '../../../api/client.ts';
import { endpoints } from '../../../api/endpoints.ts';
import {
  flushOutbox,
  pendingSets,
  restoreSets,
  takeWorkoutSets,
  whenFlushIdle,
} from '../utils/outbox.ts';
import { workoutKeys } from './workoutHooks.ts';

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

// Waiting sets are sent when the page opens, when the phone gets signal back and when the app
// comes back on screen.
export const useOutboxSync = (): void => {
  useEffect(() => {
    const flush = () => {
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
  }, []);
};

export const useWorkoutSummary = (clientId: string, enabled: boolean) =>
  useQuery<WorkoutSummaryResponse>({
    queryKey: workoutLogKeys.summary(clientId),
    enabled,
    gcTime: 0,
    retry: false,
    queryFn: async () => {
      await flushWorkoutSets();
      // A set still waiting on the phone means the server cannot see every set yet, so the
      // weight rule must not run: treat it as no signal.
      if (pendingSets().some((item) => item.workout.clientId === clientId)) {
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
