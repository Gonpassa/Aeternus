import { useState, type FormEvent } from 'react';
import type { CreateReadingRequest, Tracker } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { FieldLabel } from '../../../../atoms/FieldLabel/FieldLabel.tsx';
import { Input } from '../../../../atoms/Input/Input.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { TrackerFieldInput } from '../TrackerFieldInput/TrackerFieldInput.tsx';
import { blankDrafts, readingProblem, toReadingRequest } from './ReadingForm.utils.ts';

export interface ReadingFormProps {
  tracker: Tracker;
  // The user's own day, passed in so the form never reads the clock itself.
  localDate: string;
  onSubmit: (input: CreateReadingRequest) => Promise<void>;
  onCancel: () => void;
}

// A reading is a date and a value for the fields it has one for. Saving appends it; a mistaken
// one is deleted afterwards, not corrected (ADR 0020).
export function ReadingForm({ tracker, localDate, onSubmit, onCancel }: ReadingFormProps) {
  const [date, setDate] = useState(localDate);
  const [drafts, setDrafts] = useState(() => blankDrafts(tracker));
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = date ? readingProblem(tracker, drafts) : 'Pick a date.';
    setProblem(found);
    if (found) return;
    setSaving(true);
    try {
      await onSubmit(toReadingRequest(tracker, drafts, date));
    } catch {
      // The global toast interceptor has already surfaced it; the form keeps what was typed.
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack
      as="form"
      direction="column"
      gap="4"
      onSubmit={submit}
      aria-label={`Add a reading to ${tracker.name}`}
    >
      <FieldLabel>
        Date
        <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
      </FieldLabel>
      {tracker.fields.map((field) => (
        <TrackerFieldInput
          key={field.id}
          kind={field.kind}
          unit={field.unit}
          label={field.name}
          value={drafts[field.id] ?? { value: null, right: null }}
          invalid={problem !== null}
          onChange={(next) => setDrafts((current) => ({ ...current, [field.id]: next }))}
        />
      ))}
      {problem && (
        <Text variant="formError" role="alert">
          {problem}
        </Text>
      )}
      <Stack justify="flex-end" gap="3">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          Save reading
        </Button>
      </Stack>
    </Stack>
  );
}
