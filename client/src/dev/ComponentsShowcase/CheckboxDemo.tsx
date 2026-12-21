import { useState } from 'react';
import { Checkbox } from '../../atoms/Checkbox/Checkbox.tsx';
import { Stack } from '../../atoms/Stack/Stack.tsx';
import { Section } from './Section.tsx';

export function CheckboxDemo() {
  const [reached, setReached] = useState(true);
  const [pending, setPending] = useState(false);

  return (
    <Section title="Checkbox" description="a tick box with its label, from atoms/Checkbox">
      <Stack direction="column" gap="3">
        <Checkbox checked={reached} onChange={setReached}>
          Run a 10k
        </Checkbox>
        <Checkbox checked={pending} onChange={setPending}>
          Run a half marathon
        </Checkbox>
        <Checkbox checked disabled onChange={() => {}}>
          Disabled and ticked
        </Checkbox>
      </Stack>
    </Section>
  );
}
