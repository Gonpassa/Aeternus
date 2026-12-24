import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { isAxiosError } from 'axios';
import type { WorkoutSetRequest } from '@nee3/shared-types';
import { queryWrapper } from '../../../test/queryWrapper.tsx';
import { enqueueSet } from '../utils/outbox.ts';
import { useWorkoutSummary } from './logHooks.ts';

const quiet = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>();
  return { ...actual, default: { ...actual.default, create: () => quiet } };
});
vi.mock('../../../api/client.ts', () => ({ apiClient: {} }));

const queued: WorkoutSetRequest = {
  clientId: 'set-aaaa-1',
  workout: { clientId: 'workout-client-id-0001', routineId: 9, startedAt: '2026-12-20T10:00:00Z' },
  exerciseId: 1,
  setNumber: 1,
  side: 'both',
  reps: 5,
  weight: 200,
  loggedAt: '2026-12-20T10:01:00Z',
};

const answered = (status: number) =>
  Object.assign(new Error('answered'), { isAxiosError: true, response: { status } });

// Intent: Finish shows the summary only once the server has every set of the workout, and a
// workout the server has not heard of yet has no sets, not an error.
describe('useWorkoutSummary', () => {
  beforeEach(() => {
    localStorage.clear();
    quiet.get.mockReset();
    quiet.put.mockReset();
  });

  it('reads the summary once every set is saved', async () => {
    quiet.get.mockResolvedValue({ data: { lines: [] } });
    const { result } = renderHook(() => useWorkoutSummary('workout-client-id-0001', true), {
      wrapper: queryWrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(quiet.get).toHaveBeenCalledTimes(1);
  });

  it('fails as no signal while a set of this workout still waits on the phone', async () => {
    enqueueSet(queued);
    quiet.put.mockRejectedValue(new Error('Network Error'));
    const { result } = renderHook(() => useWorkoutSummary('workout-client-id-0001', true), {
      wrapper: queryWrapper(),
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    // The screen reads an error with no answer from the server as no signal.
    expect(isAxiosError(result.current.error) && result.current.error.response).toBeFalsy();
    expect(quiet.get).not.toHaveBeenCalled();
  });

  it('answers a workout the server does not know with no lines', async () => {
    quiet.get.mockRejectedValue(answered(404));
    const { result } = renderHook(() => useWorkoutSummary('workout-client-id-0001', true), {
      wrapper: queryWrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ lines: [] });
  });
});
