import type { TrackerFieldKind } from '@nee3/shared-types';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { TrackerCountInput } from '../../../../atoms/TrackerCountInput/TrackerCountInput.tsx';
import { TrackerDurationInput } from '../../../../atoms/TrackerDurationInput/TrackerDurationInput.tsx';
import { TrackerNumberInput } from '../../../../atoms/TrackerNumberInput/TrackerNumberInput.tsx';
import { TrackerPairInput } from '../../../../atoms/TrackerPairInput/TrackerPairInput.tsx';

import type { FieldDraft } from './TrackerFieldInput.utils.ts';

export interface TrackerFieldInputProps {
  kind: TrackerFieldKind;
  unit: string | null;
  label: string;
  value: FieldDraft;
  onChange: (value: FieldDraft) => void;
  invalid?: boolean;
}

// The input for a field's kind, named by a visible label. A count that has not been touched
// shows zero but holds no value, so a reading can leave a count out.
export function TrackerFieldInput({
  kind,
  unit,
  label,
  value,
  onChange,
  invalid,
}: TrackerFieldInputProps) {
  return (
    <Stack direction="column" gap="1.5">
      <Text textStyle="label" aria-hidden="true">
        {label}
      </Text>
      {kind === 'number' && (
        <TrackerNumberInput
          aria-label={label}
          unit={unit}
          value={value.value}
          invalid={invalid}
          onChange={(next) => onChange({ value: next, right: null })}
        />
      )}
      {kind === 'pair' && (
        <TrackerPairInput
          aria-label={label}
          unit={unit}
          value={{ left: value.value, right: value.right }}
          invalid={invalid}
          onChange={({ left, right }) => onChange({ value: left, right })}
        />
      )}
      {kind === 'count' && (
        <TrackerCountInput
          aria-label={label}
          value={value.value ?? 0}
          onChange={(next) => onChange({ value: next, right: null })}
        />
      )}
      {kind === 'duration' && (
        <TrackerDurationInput
          aria-label={label}
          value={value.value}
          invalid={invalid}
          onChange={(next) => onChange({ value: next, right: null })}
        />
      )}
    </Stack>
  );
}
