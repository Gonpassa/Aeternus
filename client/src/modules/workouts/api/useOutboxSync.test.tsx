import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { WorkoutSetRequest } from '@nee3/shared-types';
import { enqueueSet, pendingSets } from '../utils/outbox.ts';
import { enqueueWeight, pendingWeights } from '../utils/weightOutbox.ts';

const quiet = vi.hoisted(() => ({
  get: vi.fn(),
  put: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
}));

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>();
  return { ...actual, default: { ...actual.default, create: () => quiet } };
});
vi.mock('../../../api/client.ts', () => ({ apiClient: {} }));

const { useOutboxSync } = await import('./logHooks.ts');

const waiting = (clientId: string): WorkoutSetRequest => ({
  clientId,
  workout: { clientId: 'workout-client-id-0001', routineId: 9, startedAt: '2026-12-20T10:00:00Z' },
  exerciseId: 1,
  setNumber: 1,
  side: 'both',
  reps: 5,
  weight: 200,
  loggedAt: '2026-12-20T10:01:00Z',
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

const settle = () =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

// Intent: waiting sets are sent when the page opens, when the phone is online again and when the
// app comes back on screen, and not when it goes off screen.
describe('useOutboxSync', () => {
  beforeEach(() => {
    localStorage.clear();
    quiet.put.mockReset();
    quiet.put.mockResolvedValue({});
    quiet.patch.mockReset();
    quiet.patch.mockResolvedValue({ data: { plan: { exercises: [], routines: [] } } });
  });

  it('sends the waiting sets when the page opens', async () => {
    enqueueSet(waiting('set-aaaa-1'));
    renderHook(() => useOutboxSync(), { wrapper });
    await settle();
    expect(quiet.put).toHaveBeenCalledTimes(1);
    expect(pendingSets()).toEqual([]);
  });

  it('sends them again when the phone comes back online', async () => {
    renderHook(() => useOutboxSync(), { wrapper });
    await settle();
    enqueueSet(waiting('set-aaaa-2'));
    window.dispatchEvent(new Event('online'));
    await settle();
    expect(quiet.put).toHaveBeenCalledTimes(1);
  });

  it('sends them when the app is shown again, not when it is hidden', async () => {
    renderHook(() => useOutboxSync(), { wrapper });
    await settle();
    enqueueSet(waiting('set-aaaa-3'));
    const visibility = vi.spyOn(document, 'visibilityState', 'get');
    visibility.mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    await settle();
    expect(quiet.put).not.toHaveBeenCalled();
    visibility.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    await settle();
    expect(quiet.put).toHaveBeenCalledTimes(1);
    visibility.mockRestore();
  });

  // AETE-42's pick: a first weight typed with no signal is kept on the phone and sent later.
  it('keeps a first weight when the send gets no answer and sends it when signal returns', async () => {
    enqueueWeight(7, 135);
    quiet.patch.mockRejectedValueOnce(new Error('Network Error'));
    renderHook(() => useOutboxSync(), { wrapper });
    await settle();
    expect(pendingWeights()).toEqual({ 7: 135 });
    window.dispatchEvent(new Event('online'));
    await settle();
    expect(quiet.patch).toHaveBeenLastCalledWith('/workouts/exercises/7', { weight: 135 });
    expect(pendingWeights()).toEqual({});
  });
});
