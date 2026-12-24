import { beforeEach, describe, expect, it } from 'vitest';
import type { WorkoutSetRequest } from '@nee3/shared-types';
import { enqueueSet, flushOutbox, pendingSets, takeWorkoutSets } from './outbox.ts';

const item = (clientId: string, reps: number | null, loggedAt: string): WorkoutSetRequest => ({
  clientId,
  workout: { clientId: 'workout-client-id-0001', routineId: 9, startedAt: '2026-12-20T10:00:00Z' },
  exerciseId: 1,
  setNumber: 1,
  side: 'both',
  reps,
  weight: 200,
  loggedAt,
});

const statusOf = (error: unknown) => (error as { status?: number }).status;

// Intent: each set goes to the outbox first and is sent again until it is saved.
describe('workout outbox', () => {
  beforeEach(() => localStorage.clear());

  it('keeps one item per set, the newest change', () => {
    enqueueSet(item('set-aaaa-1', 5, '2026-12-20T10:01:00Z'));
    enqueueSet(item('set-aaaa-1', 4, '2026-12-20T10:02:00Z'));
    expect(pendingSets().map((queued) => queued.reps)).toEqual([4]);
  });

  it('sends in order and empties on success', async () => {
    enqueueSet(item('set-aaaa-1', 5, '2026-12-20T10:01:00Z'));
    enqueueSet(item('set-aaaa-2', 5, '2026-12-20T10:02:00Z'));
    const sent: string[] = [];
    await flushOutbox(async (queued) => {
      sent.push(queued.clientId);
    }, statusOf);
    expect(sent).toEqual(['set-aaaa-1', 'set-aaaa-2']);
    expect(pendingSets()).toEqual([]);
  });

  it('keeps every set and stops when there is no signal', async () => {
    enqueueSet(item('set-aaaa-1', 5, '2026-12-20T10:01:00Z'));
    enqueueSet(item('set-aaaa-2', 5, '2026-12-20T10:02:00Z'));
    let calls = 0;
    await flushOutbox(async () => {
      calls += 1;
      throw new Error('Network Error');
    }, statusOf);
    expect(calls).toBe(1);
    expect(pendingSets()).toHaveLength(2);
  });

  it('drops a set the server refuses, so it cannot hold up the ones behind it', async () => {
    enqueueSet(item('set-aaaa-1', 5, '2026-12-20T10:01:00Z'));
    enqueueSet(item('set-aaaa-2', 5, '2026-12-20T10:02:00Z'));
    const sent: string[] = [];
    await flushOutbox(async (queued) => {
      sent.push(queued.clientId);
      if (queued.clientId === 'set-aaaa-1') throw Object.assign(new Error('bad'), { status: 400 });
    }, statusOf);
    expect(sent).toEqual(['set-aaaa-1', 'set-aaaa-2']);
    expect(pendingSets()).toEqual([]);
  });

  it('keeps a change made to a set while its earlier change was being sent', async () => {
    enqueueSet(item('set-aaaa-1', 5, '2026-12-20T10:01:00Z'));
    const sent: (number | null)[] = [];
    await flushOutbox(async (queued) => {
      sent.push(queued.reps);
      if (sent.length === 1) enqueueSet(item('set-aaaa-1', 4, '2026-12-20T10:02:00Z'));
    }, statusOf);
    expect(sent).toEqual([5, 4]);
    expect(pendingSets()).toEqual([]);
  });

  it('drops the waiting sets of a discarded workout', () => {
    enqueueSet(item('set-aaaa-1', 5, '2026-12-20T10:01:00Z'));
    const taken = takeWorkoutSets('workout-client-id-0001');
    expect(taken.map((queued) => queued.clientId)).toEqual(['set-aaaa-1']);
    expect(pendingSets()).toEqual([]);
  });
});
