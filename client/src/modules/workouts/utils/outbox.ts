import type { WorkoutSetRequest } from '@nee3/shared-types';

export const OUTBOX_KEY = 'aeternus.workouts.outbox';

const read = (): WorkoutSetRequest[] => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(OUTBOX_KEY) ?? '[]');
    return Array.isArray(parsed) ? (parsed as WorkoutSetRequest[]) : [];
  } catch {
    return [];
  }
};

const write = (items: WorkoutSetRequest[]): void => {
  localStorage.setItem(OUTBOX_KEY, JSON.stringify(items));
};

export const pendingSets = (): WorkoutSetRequest[] => read();

// A set changed twice before it was sent is one item: the server keeps only the newest change
// of a set anyway, and a long gym session with no signal stays small.
export const enqueueSet = (item: WorkoutSetRequest): void => {
  const items = read().filter((queued) => queued.clientId !== item.clientId);
  write([...items, item]);
};

// Takes a workout's waiting sets out of the outbox and returns them, so a discard can put them
// back if the delete does not go through.
export const takeWorkoutSets = (workoutClientId: string): WorkoutSetRequest[] => {
  const all = read();
  write(all.filter((queued) => queued.workout.clientId !== workoutClientId));
  return all.filter((queued) => queued.workout.clientId === workoutClientId);
};

export const restoreSets = (items: WorkoutSetRequest[]): void => {
  const queuedNow = read();
  write([
    ...items.filter((item) => !queuedNow.some((queued) => queued.clientId === item.clientId)),
    ...queuedNow,
  ]);
};

// Whether a failed send is worth trying again. No answer, a server error, a signed-out session
// or a throttle all pass; any other refusal would be refused again forever and would hold up
// every set behind it.
export const isRetryable = (status: number | undefined): boolean =>
  status === undefined || status >= 500 || status === 401 || status === 408 || status === 429;

let flushing: Promise<void> | null = null;

// Sends the waiting sets oldest first and stops at the first that should be retried. One send
// runs at a time, so the online, visibility and open triggers cannot race each other. An item
// is removed only if it is still the one that was sent: a newer change to the same set that
// arrived while the request was out stays queued and goes next.
const sendNext = async (
  send: (item: WorkoutSetRequest) => Promise<void>,
  statusOf: (error: unknown) => number | undefined,
): Promise<void> => {
  const [item] = read();
  if (!item) return;
  try {
    await send(item);
  } catch (error) {
    if (isRetryable(statusOf(error))) return;
  }
  write(
    read().filter(
      (queued) => !(queued.clientId === item.clientId && queued.loggedAt === item.loggedAt),
    ),
  );
  await sendNext(send, statusOf);
};

// Resolves once the flush now running, if any, has ended: every waiting set sent or the first
// retryable failure.
export const whenFlushIdle = (): Promise<void> => flushing ?? Promise.resolve();

export const flushOutbox = (
  send: (item: WorkoutSetRequest) => Promise<void>,
  statusOf: (error: unknown) => number | undefined,
): Promise<void> => {
  if (!flushing) {
    flushing = sendNext(send, statusOf).finally(() => {
      flushing = null;
    });
  }
  return flushing;
};
