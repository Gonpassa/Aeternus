import { useState } from 'react';
import { Button } from '../../atoms/Button/Button.tsx';
import { Stack } from '../../atoms/Stack/Stack.tsx';
import { TrackerCountInput } from '../../atoms/TrackerCountInput/TrackerCountInput.tsx';
import { TrackerValue } from '../../atoms/TrackerValue/TrackerValue.tsx';
import { Section } from './Section.tsx';

export function TrackerCountInputDemo() {
  const [value, setValue] = useState<number | null>(8);
  return (
    <Section
      title="TrackerCountInput"
      description="a count stepped one at a time, from atoms/TrackerCountInput - its value comes through props, so the Tap button supplies it from outside the atom"
    >
      <Stack align="center" gap="4" wrap="wrap">
        <TrackerCountInput aria-label="Pull-ups" value={value} onChange={setValue} />
        <Button variant="outline" onClick={() => setValue((count) => (count ?? 0) + 1)}>
          Tap
        </Button>
        <TrackerValue kind="count" value={value ?? 0} />
      </Stack>
    </Section>
  );
}
