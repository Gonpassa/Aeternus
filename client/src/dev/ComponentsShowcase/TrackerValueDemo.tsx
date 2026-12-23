import { Stack } from '../../atoms/Stack/Stack.tsx';
import { Text } from '../../atoms/Text/Text.tsx';
import { TrackerValue } from '../../atoms/TrackerValue/TrackerValue.tsx';
import { Section } from './Section.tsx';

export function TrackerValueDemo() {
  return (
    <Section
      title="TrackerValue"
      description="how each Tracker field kind is displayed, from atoms/TrackerValue"
    >
      <Stack direction="column" gap="2">
        <Stack gap="3">
          <Text variant="muted">Number</Text>
          <TrackerValue kind="number" unit="km" value={16} />
        </Stack>
        <Stack gap="3">
          <Text variant="muted">Pair</Text>
          <TrackerValue kind="pair" unit="°" value={24} rightValue={30} />
        </Stack>
        <Stack gap="3">
          <Text variant="muted">Count</Text>
          <TrackerValue kind="count" value={12} />
        </Stack>
        <Stack gap="3">
          <Text variant="muted">Duration</Text>
          <TrackerValue kind="duration" value={3725} />
        </Stack>
        <Stack gap="3">
          <Text variant="muted">No value</Text>
          <TrackerValue kind="number" unit="km" value={null} />
        </Stack>
      </Stack>
    </Section>
  );
}
