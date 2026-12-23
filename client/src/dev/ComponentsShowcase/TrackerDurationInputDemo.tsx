import { useState } from 'react';
import { Stack } from '../../atoms/Stack/Stack.tsx';
import { Text } from '../../atoms/Text/Text.tsx';
import { TrackerDurationInput } from '../../atoms/TrackerDurationInput/TrackerDurationInput.tsx';
import { TrackerValue } from '../../atoms/TrackerValue/TrackerValue.tsx';
import { Section } from './Section.tsx';

export function TrackerDurationInputDemo() {
  const [value, setValue] = useState<number | null>(95);
  return (
    <Section
      title="TrackerDurationInput"
      description="hours, minutes and seconds as one number of seconds, from atoms/TrackerDurationInput"
    >
      <Stack align="center" gap="4" wrap="wrap">
        <TrackerDurationInput aria-label="Handstand hold" value={value} onChange={setValue} />
        <Text variant="muted">Reads as</Text>
        <TrackerValue kind="duration" value={value} />
      </Stack>
    </Section>
  );
}
