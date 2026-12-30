import { useQuery } from '@tanstack/react-query';
import type {
  ExerciseProgressEntry,
  ExerciseProgressResponse,
  ExerciseWeightEntry,
  ExerciseWeightsResponse,
  WorkoutHistoryCard,
  WorkoutHistoryResponse,
} from '@nee3/shared-types';
import { apiClient } from '../../../api/client.ts';
import { endpoints } from '../../../api/endpoints.ts';

// One prefix for the history page and every exercise's weights and progress, so finishing a workout
// refreshes both with a single invalidation.
export const workoutHistoryKeys = {
  all: ['workouts', 'history'] as const,
  list: ['workouts', 'history', 'list'] as const,
  progress: (exerciseId: number) => ['workouts', 'history', 'progress', exerciseId] as const,
  weights: (exerciseId: number) => ['workouts', 'history', 'weights', exerciseId] as const,
};

export const useWorkoutHistory = () =>
  useQuery<WorkoutHistoryCard[]>({
    queryKey: workoutHistoryKeys.list,
    queryFn: async () => {
      const { data } = await apiClient.get<WorkoutHistoryResponse>(endpoints.workoutHistory);
      return data.workouts;
    },
  });

export const useExerciseWeights = (exerciseId: number) =>
  useQuery<ExerciseWeightEntry[]>({
    queryKey: workoutHistoryKeys.weights(exerciseId),
    queryFn: async () => {
      const { data } = await apiClient.get<ExerciseWeightsResponse>(
        endpoints.workoutExerciseWeights(exerciseId),
      );
      return data.entries;
    },
  });

export const useExerciseProgress = (exerciseId: number) =>
  useQuery<ExerciseProgressEntry[]>({
    queryKey: workoutHistoryKeys.progress(exerciseId),
    queryFn: async () => {
      const { data } = await apiClient.get<ExerciseProgressResponse>(
        endpoints.workoutExerciseProgress(exerciseId),
      );
      return data.entries;
    },
  });
