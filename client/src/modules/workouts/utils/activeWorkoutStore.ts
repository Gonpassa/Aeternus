import { useSyncExternalStore } from 'react';
import type { ActiveWorkout } from './workoutLogic.ts';

export const ACTIVE_KEY = 'aeternus.workouts.active';

const listeners = new Set<() => void>();

// useSyncExternalStore needs a stable value between changes, so the parsed workout is cached
// against the stored text.
let cachedText: string | null = null;
let cachedValue: ActiveWorkout | null = null;

export const readActive = (): ActiveWorkout | null => {
  const text = localStorage.getItem(ACTIVE_KEY);
  if (text === cachedText) return cachedValue;
  cachedText = text;
  try {
    cachedValue = text ? (JSON.parse(text) as ActiveWorkout) : null;
  } catch {
    cachedValue = null;
  }
  return cachedValue;
};

export const writeActive = (active: ActiveWorkout | null): void => {
  if (active) localStorage.setItem(ACTIVE_KEY, JSON.stringify(active));
  else localStorage.removeItem(ACTIVE_KEY);
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};

export const useActiveWorkout = (): ActiveWorkout | null =>
  useSyncExternalStore(subscribe, readActive);
