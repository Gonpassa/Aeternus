import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { isAxiosError } from 'axios';
import type { WorkoutSetRequest } from '@nee3/shared-types';
import { queryWrapper } from '../../../test/queryWrapper.tsx';
import { enqueueSet, pendingSets } from '../utils/outbox.ts';
import { flushWorkoutSets, useDiscardWorkout, useWorkoutSummary } from './logHooks.ts';

const quiet = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), delete: vi.fn() }));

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
    quiet.delete.mockReset();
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

// Intent: a discarded workout is not brought back by a set still on its way: the workout's
// waiting sets leave the outbox and any send in flight ends before the delete, and a delete
// that fails puts them back so the workout is kept whole.
describe('useDiscardWorkout', () => {
  beforeEach(() => {
    localStorage.clear();
    quiet.get.mockReset();
    quiet.put.mockReset();
    quiet.delete.mockReset();
  });

  const discardHook = () => renderHook(() => useDiscardWorkout(), { wrapper: queryWrapper() });

  it('takes the workout out of the outbox and deletes it', async () => {
    enqueueSet(queued);
    quiet.delete.mockResolvedValue({});
    const { result } = discardHook();
    await act(() => result.current.mutateAsync('workout-client-id-0001'));
    expect(quiet.delete).toHaveBeenCalledTimes(1);
    expect(pendingSets()).toEqual([]);
  });

  it('waits for a send already out before it deletes', async () => {
    enqueueSet(queued);
    let landed = false;
    let finishSend: () => void = () => {};
    quiet.put.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finishSend = () => {
            landed = true;
            resolve();
          };
        }),
    );
    quiet.delete.mockImplementation(async () => {
      expect(landed).toBe(true);
    });
    const sending = flushWorkoutSets();
    const { result } = discardHook();
    const discarding = act(() => result.current.mutateAsync('workout-client-id-0001'));
    expect(quiet.delete).not.toHaveBeenCalled();
    finishSend();
    await sending;
    await discarding;
    expect(quiet.delete).toHaveBeenCalledTimes(1);
  });

  it('puts the sets back when the delete does not go through', async () => {
    enqueueSet(queued);
    quiet.delete.mockRejectedValue(new Error('Network Error'));
    const { result } = discardHook();
    await act(() => result.current.mutateAsync('workout-client-id-0001').catch(() => undefined));
    expect(pendingSets().map((item) => item.clientId)).toEqual(['set-aaaa-1']);
  });

  it('counts a workout the server never heard of as discarded', async () => {
    quiet.delete.mockRejectedValue(answered(404));
    const { result } = discardHook();
    await act(() => result.current.mutateAsync('workout-client-id-0001'));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});
