import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ExerciseInput,
  UpdateExerciseRequest,
  WorkoutPlan,
  WorkoutPlanResponse,
} from '@nee3/shared-types';
import { isAxiosError } from 'axios';
import { toaster } from '../../../atoms/Toaster/Toaster.tsx';
import { apiClient } from '../../../api/client.ts';
import { endpoints } from '../../../api/endpoints.ts';

export const workoutKeys = { plan: ['workouts', 'plan'] as const };

export const useWorkoutPlan = () =>
  useQuery<WorkoutPlan>({
    queryKey: workoutKeys.plan,
    queryFn: async () => {
      const { data } = await apiClient.get<WorkoutPlanResponse>(endpoints.workoutPlan);
      return data.plan;
    },
  });

// Every plan write answers with the whole plan, which replaces the cached one: there is no
// second copy of a routine to go stale.
const usePlanWrite = <TVariables>(
  send: (variables: TVariables) => Promise<WorkoutPlanResponse>,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: (response) => queryClient.setQueryData(workoutKeys.plan, response.plan),
    // The client's interceptor toasts only failures with no answer or a 5xx; the server's
    // reason for a refused plan edit (a bad range, a plan that is not empty) is shown here.
    onError: (error) => {
      const reason = isAxiosError<{ error?: string }>(error) ? error.response?.data?.error : null;
      if (reason) toaster.create({ type: 'error', title: reason });
    },
  });
};

export const useCreateExercise = () =>
  usePlanWrite(async (input: ExerciseInput) => {
    const { data } = await apiClient.post<WorkoutPlanResponse>(endpoints.workoutExercises, input);
    return data;
  });

export const useUpdateExercise = () =>
  usePlanWrite(async ({ id, ...edit }: UpdateExerciseRequest & { id: number }) => {
    const { data } = await apiClient.patch<WorkoutPlanResponse>(
      endpoints.workoutExercise(id),
      edit,
    );
    return data;
  });

export const useCreateRoutine = () =>
  usePlanWrite(async (name: string) => {
    const { data } = await apiClient.post<WorkoutPlanResponse>(endpoints.workoutRoutines, { name });
    return data;
  });

export const useRenameRoutine = () =>
  usePlanWrite(async ({ id, name }: { id: number; name: string }) => {
    const { data } = await apiClient.patch<WorkoutPlanResponse>(endpoints.workoutRoutine(id), {
      name,
    });
    return data;
  });

export const useDeleteRoutine = () =>
  usePlanWrite(async (id: number) => {
    const { data } = await apiClient.delete<WorkoutPlanResponse>(endpoints.workoutRoutine(id));
    return data;
  });

export const useOrderRoutines = () =>
  usePlanWrite(async (ids: number[]) => {
    const { data } = await apiClient.put<WorkoutPlanResponse>(endpoints.workoutRoutinesOrder, {
      ids,
    });
    return data;
  });

export const useCreateSlot = () =>
  usePlanWrite(async ({ routineId, exerciseId }: { routineId: number; exerciseId: number }) => {
    const { data } = await apiClient.post<WorkoutPlanResponse>(endpoints.workoutSlots(routineId), {
      exerciseId,
    });
    return data;
  });

export const useReplaceSlot = () =>
  usePlanWrite(
    async ({
      routineId,
      slotId,
      exerciseId,
    }: {
      routineId: number;
      slotId: number;
      exerciseId: number;
    }) => {
      const { data } = await apiClient.patch<WorkoutPlanResponse>(
        endpoints.workoutSlot(routineId, slotId),
        { exerciseId },
      );
      return data;
    },
  );

export const useDeleteSlot = () =>
  usePlanWrite(async ({ routineId, slotId }: { routineId: number; slotId: number }) => {
    const { data } = await apiClient.delete<WorkoutPlanResponse>(
      endpoints.workoutSlot(routineId, slotId),
    );
    return data;
  });

export const useOrderSlots = () =>
  usePlanWrite(async ({ routineId, ids }: { routineId: number; ids: number[] }) => {
    const { data } = await apiClient.put<WorkoutPlanResponse>(
      endpoints.workoutSlotsOrder(routineId),
      { ids },
    );
    return data;
  });

export const useImportPlanFile = () =>
  usePlanWrite(async (file: unknown) => {
    const { data } = await apiClient.post<WorkoutPlanResponse>(endpoints.workoutPlanImport, file);
    return data;
  });

export const useStarterPlan = () =>
  usePlanWrite<void>(async () => {
    const { data } = await apiClient.post<WorkoutPlanResponse>(endpoints.workoutPlanStarter);
    return data;
  });
