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
import { flushOutbox } from '../utils/outbox.ts';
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

// The outbox has its own client: a send with no signal is expected in a gym and is retried, so
// it must not raise the app's "Something went wrong" toast each time.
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
    queryFn: async () => {
      await flushWorkoutSets();
      const { data } = await apiClient.get<WorkoutSummaryResponse>(
        endpoints.workoutSummary(clientId),
      );
      return data;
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
      await apiClient.delete(endpoints.workoutSession(clientId));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: workoutLogKeys.state }),
  });
};
