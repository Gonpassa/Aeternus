import { useState } from 'react';
import { Stack } from '../../atoms/Stack/Stack.tsx';
import { Text } from '../../atoms/Text/Text.tsx';
import {
  TrackerPairInput,
  type PairValue,
} from '../../atoms/TrackerPairInput/TrackerPairInput.tsx';
import { TrackerValue } from '../../atoms/TrackerValue/TrackerValue.tsx';
import { Section } from './Section.tsx';

export function TrackerPairInputDemo() {
  const [value, setValue] = useState<PairValue>({ left: 24, right: 30 });
  return (
    <Section
      title="TrackerPairInput"
      description="one value per side with a single unit, from atoms/TrackerPairInput"
    >
      <Stack align="center" gap="4" wrap="wrap">
        <TrackerPairInput
          aria-label="Internal rotation"
          unit="°"
          value={value}
          onChange={setValue}
        />
        <Text variant="muted">Reads as</Text>
        <TrackerValue kind="pair" unit="°" value={value.left} rightValue={value.right} />
      </Stack>
    </Section>
  );
}
