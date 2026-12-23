import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import type { ProgressReading } from '../../utils/goalProgress.ts';

// A row of pills with the label beneath it. The label carries the reading in words, so the pills
// are decoration for anyone who cannot see them, and the role is there for the one who reads
// it aloud.
export function GoalProgressBar({
  reading,
  name,
  showName = false,
}: {
  reading: ProgressReading;
  // What the pills measure, for the accessible name: "Longest run", "Milestones".
  name: string;
  // Print the name before the reading, for the goal page where more than one bar can stand.
  showName?: boolean;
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
        gap="1"
      >
        {Array.from({ length: reading.pills.total }, (_, index) => {
          const filled = index < reading.pills.filled;
          return (
            <Stack
              // The pills have no identity beyond their place in the row.
              // eslint-disable-next-line react/no-array-index-key
              key={index}
              data-filled={filled}
              flex="1"
              h="2"
              borderRadius="pills"
              bg={filled ? 'inkBlue' : 'subtle'}
            />
          );
        })}
      </Stack>
      <Text textStyle="label" color="muted">
        {showName ? `${name} · ${reading.label}` : reading.label}
      </Text>
    </Stack>
  );
}
