import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import type { ProgressReading } from '../../utils/goalProgress.ts';

// The progress mark ADR 0019 chose: a bar, with the label beside it. The label carries the
// reading in words, so the bar is decoration for anyone who cannot see it, and the role is
// there for the one who reads it aloud.
export function GoalProgressBar({
  reading,
  name,
}: {
  reading: ProgressReading;
  // What the bar measures, for its accessible name: "Longest run", "Milestones".
  name: string;
}) {
  const percent = Math.round(reading.fraction * 100);
  return (
    <Stack direction="column" gap="1.5">
      <Stack
        role="progressbar"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={reading.label}
        h="2"
        borderRadius="pills"
        bg="subtle"
        overflow="hidden"
      >
        <Stack h="100%" w={`${percent}%`} borderRadius="pills" bg="inkBlue" />
      </Stack>
      <Text textStyle="label" color="muted">
        {reading.label}
      </Text>
    </Stack>
  );
}
