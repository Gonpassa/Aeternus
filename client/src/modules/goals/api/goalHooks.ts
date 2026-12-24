import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CloseGoalRequest,
  CreateGoalLinkRequest,
  GoalAttachment,
  GoalAttachmentResponse,
  CreateGoalCheckInRequest,
  CreateGoalRequest,
  CreateReadingRequest,
  UpdateTrackerRequest,
  GoalCheckInResponse,
  GoalDetail,
  GoalMilestone,
  GoalMilestoneInput,
  GoalMilestoneResponse,
  ReadingResponse,
  TrackerReading,
  GoalResponse,
  GoalsResponse,
  GoalSummaryResponse,
  GoalWithMilestones,
  SetGoalHomeRequest,
  UpdateGoalMilestoneRequest,
  UpdateGoalRequest,
} from '@nee3/shared-types';
import { apiClient } from '../../../api/client.ts';
import { endpoints } from '../../../api/endpoints.ts';

export const goalKeys = {
  all: ['goals'] as const,
  list: () => ['goals', 'list'] as const,
  detail: (id: number) => ['goals', 'detail', id] as const,
  summary: (asOf: string) => ['goals', 'summary', asOf] as const,
};

export const useGoals = () =>
  useQuery<GoalWithMilestones[]>({
    queryKey: goalKeys.list(),
    queryFn: async () => {
      const { data } = await apiClient.get<GoalsResponse>(endpoints.goals);
      return data.goals;
    },
  });

export const useGoal = (id: number) =>
  useQuery<GoalDetail>({
    queryKey: goalKeys.detail(id),
    queryFn: async () => {
      const { data } = await apiClient.get<GoalResponse>(endpoints.goal(id));
      return data.goal;
    },
  });

export const useGoalSummary = (asOf: string) =>
  useQuery<GoalSummaryResponse>({
    queryKey: goalKeys.summary(asOf),
    queryFn: async () => {
      const { data } = await apiClient.get<GoalSummaryResponse>(endpoints.goalsSummary, {
        params: { asOf },
      });
      return data;
    },
  });

// Every write refreshes the whole `goals` family: the list's progress, a goal page and the
// summary all read the same rows, and a stale one would show a ticked milestone as open.
const useInvalidateGoals = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: goalKeys.all });
};

export const useCreateGoal = () => {
  const invalidate = useInvalidateGoals();
  return useMutation<GoalDetail, Error, CreateGoalRequest>({
    mutationFn: async (input) => {
      const { data } = await apiClient.post<GoalResponse>(endpoints.goals, input);
      return data.goal;
    },
    onSuccess: invalidate,
  });
};

export const useUpdateGoal = (id: number) => {
  const invalidate = useInvalidateGoals();
  return useMutation<GoalDetail, Error, UpdateGoalRequest>({
    mutationFn: async (input) => {
      const { data } = await apiClient.patch<GoalResponse>(endpoints.goal(id), input);
      return data.goal;
    },
    onSuccess: invalidate,
  });
};

export const useCloseGoal = (id: number) => {
  const invalidate = useInvalidateGoals();
  return useMutation<GoalDetail, Error, CloseGoalRequest>({
    mutationFn: async (input) => {
      const { data } = await apiClient.post<GoalResponse>(endpoints.goalStatus(id), input);
      return data.goal;
    },
    onSuccess: invalidate,
  });
};

export const useCreateCheckIn = (goalId: number) => {
  const invalidate = useInvalidateGoals();
  return useMutation<GoalCheckInResponse, Error, CreateGoalCheckInRequest>({
    mutationFn: async (input) => {
      const { data } = await apiClient.post<GoalCheckInResponse>(
        endpoints.goalCheckIns(goalId),
        input,
      );
      return data;
    },
    onSuccess: invalidate,
  });
};

export const useCreateMilestone = (goalId: number) => {
  const invalidate = useInvalidateGoals();
  return useMutation<GoalMilestone, Error, GoalMilestoneInput>({
    mutationFn: async (input) => {
      const { data } = await apiClient.post<GoalMilestoneResponse>(
        endpoints.goalMilestones(goalId),
        input,
      );
      return data.milestone;
    },
    onSuccess: invalidate,
  });
};

export const useUpdateMilestone = (goalId: number) => {
  const invalidate = useInvalidateGoals();
  return useMutation<GoalMilestone, Error, { id: number } & UpdateGoalMilestoneRequest>({
    mutationFn: async ({ id, ...input }) => {
      const { data } = await apiClient.patch<GoalMilestoneResponse>(
        endpoints.goalMilestone(goalId, id),
        input,
      );
      return data.milestone;
    },
    onSuccess: invalidate,
  });
};

export const useDeleteMilestone = (goalId: number) => {
  const invalidate = useInvalidateGoals();
  return useMutation<void, Error, number>({
    mutationFn: async (id) => {
      await apiClient.delete(endpoints.goalMilestone(goalId, id));
    },
    onSuccess: invalidate,
  });
};

export const useCreateLink = (goalId: number) => {
  const invalidate = useInvalidateGoals();
  return useMutation<GoalAttachment, Error, CreateGoalLinkRequest>({
    mutationFn: async (input) => {
      const { data } = await apiClient.post<GoalAttachmentResponse>(
        endpoints.goalLinks(goalId),
        input,
      );
      return data.attachment;
    },
    onSuccess: invalidate,
  });
};

export interface UploadFileInput {
  title: string;
  localDate: string | null;
  file: Blob;
  fileName: string;
}

export const useUploadFile = (goalId: number) => {
  const invalidate = useInvalidateGoals();
  return useMutation<GoalAttachment, Error, UploadFileInput>({
    mutationFn: async ({ title, localDate, file, fileName }) => {
      const form = new FormData();
      form.append('title', title);
      if (localDate) form.append('localDate', localDate);
      form.append('file', file, fileName);
      const { data } = await apiClient.post<GoalAttachmentResponse>(
        endpoints.goalFiles(goalId),
        form,
      );
      return data.attachment;
    },
    onSuccess: invalidate,
  });
};

export const useDeleteAttachment = (goalId: number) => {
  const invalidate = useInvalidateGoals();
  return useMutation<void, Error, number>({
    mutationFn: async (id) => {
      await apiClient.delete(endpoints.goalAttachment(goalId, id));
    },
    onSuccess: invalidate,
  });
};

// Sends the whole home order at once: the server pins exactly these goals, in this order, and
// takes every other goal off home.
export const useSetGoalHome = () => {
  const invalidate = useInvalidateGoals();
  return useMutation<GoalWithMilestones[], Error, SetGoalHomeRequest>({
    mutationFn: async (input) => {
      const { data } = await apiClient.put<GoalsResponse>(endpoints.goalsHome, input);
      return data.goals;
    },
    onSuccess: invalidate,
  });
};

export const useCreateReading = (goalId: number, trackerId: number) => {
  const invalidate = useInvalidateGoals();
  return useMutation<TrackerReading, Error, CreateReadingRequest>({
    mutationFn: async (input) => {
      const { data } = await apiClient.post<ReadingResponse>(
        endpoints.goalReadings(goalId, trackerId),
        input,
      );
      return data.reading;
    },
    onSuccess: invalidate,
  });
};

export const useDeleteReading = (goalId: number, trackerId: number) => {
  const invalidate = useInvalidateGoals();
  return useMutation<void, Error, number>({
    mutationFn: async (readingId) => {
      await apiClient.delete(endpoints.goalReading(goalId, trackerId, readingId));
    },
    onSuccess: invalidate,
  });
};

export const useUpdateTracker = (goalId: number, trackerId: number) => {
  const invalidate = useInvalidateGoals();
  return useMutation<void, Error, UpdateTrackerRequest>({
    mutationFn: async (input) => {
      await apiClient.patch(endpoints.goalTracker(goalId, trackerId), input);
    },
    onSuccess: invalidate,
  });
};

export const useDeleteTracker = (goalId: number) => {
  const invalidate = useInvalidateGoals();
  return useMutation<void, Error, number>({
    mutationFn: async (trackerId) => {
      await apiClient.delete(endpoints.goalTracker(goalId, trackerId));
    },
    onSuccess: invalidate,
  });
};
