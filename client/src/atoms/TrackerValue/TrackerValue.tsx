import type { TrackerFieldKind } from '@nee3/shared-types';
import { Text, type TextProps } from '../Text/Text.tsx';
import { formatTrackerValue } from './TrackerValue.utils.ts';

export interface TrackerValueProps extends Omit<TextProps, 'children'> {
  kind: TrackerFieldKind;
  unit?: string | null;
  // Null reads as a dash: a reading need not hold every field of its tracker.
  value: number | null;
  // The second side of a pair.
  rightValue?: number | null;
}

// How every Tracker field kind is displayed: a number with its unit, a pair as left then right,
// a count as a whole number and a duration as a stopwatch reading.
export function TrackerValue({
  kind,
  unit = null,
  value,
  rightValue,
  ...textProps
}: TrackerValueProps) {
  return (
    // eslint-disable-next-line react/jsx-props-no-spreading -- a thin wrapper over Text
    <Text as="span" {...textProps}>
      {value === null ? '—' : formatTrackerValue(kind, unit, value, rightValue)}
    </Text>
  );
}
