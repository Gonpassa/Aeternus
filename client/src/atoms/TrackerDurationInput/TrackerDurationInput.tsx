import { useEffect, useState } from 'react';
import { Stack } from '../Stack/Stack.tsx';
import { TrackerNumberInput } from '../TrackerNumberInput/TrackerNumberInput.tsx';
import { splitDuration } from '../TrackerValue/TrackerValue.utils.ts';

export interface TrackerDurationInputProps {
  // Seconds, or null while nothing is entered.
  value: number | null;
  onChange: (seconds: number | null) => void;
  'aria-label': string;
  invalid?: boolean;
}

interface Parts {
  hours: number | null;
  minutes: number | null;
  seconds: number | null;
}

const toSeconds = ({ hours, minutes, seconds }: Parts): number | null =>
  hours === null && minutes === null && seconds === null
    ? null
    : (hours ?? 0) * 3600 + (minutes ?? 0) * 60 + (seconds ?? 0);

const partsOf = (value: number | null): Parts =>
  value === null ? { hours: null, minutes: null, seconds: null } : splitDuration(value);

// Hours, minutes and seconds in three boxes, reported as one number of seconds. The boxes keep
// their own text, so clearing one does not snap it back to zero while the total is unchanged.
export function TrackerDurationInput({
  value,
  onChange,
  'aria-label': label,
  invalid,
}: TrackerDurationInputProps) {
  const [parts, setParts] = useState<Parts>(() => partsOf(value));

  useEffect(() => {
    setParts((current) => (toSeconds(current) === value ? current : partsOf(value)));
  }, [value]);

  const change = (next: Parts) => {
    setParts(next);
    onChange(toSeconds(next));
  };

  return (
    <Stack align="center" gap="3" wrap="wrap" role="group" aria-label={label}>
      <TrackerNumberInput
        aria-label={`${label}, hours`}
        unit="h"
        value={parts.hours}
        invalid={invalid}
        onChange={(hours) => change({ ...parts, hours })}
      />
      <TrackerNumberInput
        aria-label={`${label}, minutes`}
        unit="min"
        value={parts.minutes}
        invalid={invalid}
        onChange={(minutes) => change({ ...parts, minutes })}
      />
      <TrackerNumberInput
        aria-label={`${label}, seconds`}
        unit="s"
        value={parts.seconds}
        invalid={invalid}
        onChange={(seconds) => change({ ...parts, seconds })}
      />
    </Stack>
  );
}
