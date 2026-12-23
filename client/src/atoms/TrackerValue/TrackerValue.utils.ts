import type { TrackerFieldKind } from '@nee3/shared-types';

// Up to two decimals and no trailing zeros: 72.5 stays 72.5 and 16 stays 16.
export const formatNumber = (value: number): string => String(Math.round(value * 100) / 100);

// A duration is stored in seconds. Under a minute it reads as seconds, then m:ss, then h:mm:ss,
// the way a stopwatch does.
export const formatDuration = (totalSeconds: number): string => {
  const whole = Math.round(totalSeconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const seconds = whole % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  if (minutes > 0) return `${minutes}:${String(seconds).padStart(2, '0')}`;
  return `${seconds} s`;
};

export const splitDuration = (
  totalSeconds: number,
): { hours: number; minutes: number; seconds: number } => ({
  hours: Math.floor(totalSeconds / 3600),
  minutes: Math.floor((totalSeconds % 3600) / 60),
  seconds: totalSeconds % 60,
});

// The one place a value turns into words, so a progress label, a readings table and a chip
// all say 24° the same way. A pair reads left then right.
export const formatTrackerValue = (
  kind: TrackerFieldKind,
  unit: string | null,
  value: number,
  right?: number | null,
): string => {
  if (kind === 'duration') return formatDuration(value);
  if (kind === 'count') return formatNumber(value);
  // A symbol like ° or % hugs the number; a word like km or books stands apart.
  const spacer = unit && /^\p{L}/u.test(unit) ? ' ' : '';
  const suffix = unit ? `${spacer}${unit}` : '';
  if (kind === 'pair' && right != null) {
    return `L ${formatNumber(value)}${suffix} · R ${formatNumber(right)}${suffix}`;
  }
  return `${formatNumber(value)}${suffix}`;
};
