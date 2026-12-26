import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { useExerciseWeights } from '../../api/historyHooks.ts';
import { dateText } from '../../utils/historyText.ts';

// The weight an exercise was done at in each finished workout, newest first. It shows nothing
// until the exercise has been done once.
export function WeightsByDate({ exerciseId }: { exerciseId: number }) {
  const weights = useExerciseWeights(exerciseId);
  if (!weights.data || weights.data.length === 0) return null;
  return (
    <Stack direction="column" gap="2">
      <Heading as="h2" variant="card">
        Weight by date
      </Heading>
      <Stack as="ul" direction="column" gap="1" m="0" p="0" listStyleType="none">
        {weights.data.map((entry) => (
          <Stack as="li" key={entry.clientId} justify="space-between" gap="3">
            <Text as="span" variant="muted">
              {dateText(entry.finishedAt)}
            </Text>
            <Text as="span">{entry.weight} lb</Text>
          </Stack>
        ))}
      </Stack>
    </Stack>
  );
}
