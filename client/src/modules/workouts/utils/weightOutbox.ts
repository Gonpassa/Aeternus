import { useSyncExternalStore } from 'react';

export const WEIGHTS_KEY = 'aeternus.workouts.weights';

// First weights typed in a workout, by exercise id, waiting to be saved. One per exercise: a
// weight typed again before the first was sent replaces it.
export type PendingWeights = Record<number, number>;

const listeners = new Set<() => void>();

// useSyncExternalStore needs a stable value between changes, so the parsed object is cached
// against the stored text.
let cachedText: string | null = null;
let cachedValue: PendingWeights = {};

export const pendingWeights = (): PendingWeights => {
  const text = localStorage.getItem(WEIGHTS_KEY);
  if (text === cachedText) return cachedValue;
  cachedText = text;
  try {
    const parsed: unknown = JSON.parse(text ?? '{}');
    cachedValue =
      parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as PendingWeights)
        : {};
  } catch {
    cachedValue = {};
  }
  return cachedValue;
};

const write = (weights: PendingWeights): void => {
  if (Object.keys(weights).length) localStorage.setItem(WEIGHTS_KEY, JSON.stringify(weights));
  else localStorage.removeItem(WEIGHTS_KEY);
  listeners.forEach((listener) => listener());
};

export const enqueueWeight = (exerciseId: number, weight: number): void => {
  write({ ...pendingWeights(), [exerciseId]: weight });
};

// Removes a weight once it was sent or refused for good, unless a newer one replaced it while
// the request was out.
export const settleWeight = (exerciseId: number, weight: number): void => {
  const waiting = pendingWeights();
  if (waiting[exerciseId] !== weight) return;
  write(Object.fromEntries(Object.entries(waiting).filter(([id]) => Number(id) !== exerciseId)));
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};

export const usePendingWeights = (): PendingWeights =>
  useSyncExternalStore(subscribe, pendingWeights);
