import { useState, type FormEvent } from 'react';
import type { Tracker, UpdateTrackerRequest } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { FieldLabel } from '../../../../atoms/FieldLabel/FieldLabel.tsx';
import { Input } from '../../../../atoms/Input/Input.tsx';
import { Select } from '../../../../atoms/Select/Select.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { PROGRESS_KIND_OPTIONS } from '../GoalForm/GoalForm.utils.ts';
import { TrackerFieldInput } from '../TrackerFieldInput/TrackerFieldInput.tsx';
import { editOf, editProblem, toTrackerRequest, type FieldEdit } from './TrackerEditForm.utils.ts';

export interface TrackerEditFormProps {
  tracker: Tracker;
  onSubmit: (input: UpdateTrackerRequest) => Promise<void>;
  onCancel: () => void;
}

// A saved tracker keeps its field kinds and which field drives progress, so its readings stay
// valid; names, units and the progress start, target and kind can change (ADR 0020).
export function TrackerEditForm({ tracker, onSubmit, onCancel }: TrackerEditFormProps) {
  const [edit, setEdit] = useState(() => editOf(tracker));
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const setField = (fieldId: number, change: Partial<FieldEdit>) =>
    setEdit((current) => ({
      ...current,
      fields: {
        ...current.fields,
        [fieldId]: { ...(current.fields[fieldId] as FieldEdit), ...change },
      },
    }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = editProblem(tracker, edit);
    setProblem(found);
    if (found) return;
    setSaving(true);
    try {
      await onSubmit(toTrackerRequest(tracker, edit));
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
      aria-label={`Edit ${tracker.name}`}
    >
      <FieldLabel>
        Tracker name
        <Input
          value={edit.name}
          onChange={(event) => setEdit((current) => ({ ...current, name: event.target.value }))}
        />
      </FieldLabel>
      {tracker.fields.map((field) => {
        const draft = edit.fields[field.id] as FieldEdit;
        const { progress } = draft;
        const unit = draft.unit.trim() || null;
        return (
          <Stack key={field.id} direction="column" gap="3" role="group" aria-label={field.name}>
            <Stack gap="3" wrap="wrap">
              <FieldLabel>
                Field name
                <Input
                  value={draft.name}
                  onChange={(event) => setField(field.id, { name: event.target.value })}
                />
              </FieldLabel>
              {(field.kind === 'number' || field.kind === 'pair') && (
                <FieldLabel>
                  Unit
                  <Input
                    value={draft.unit}
                    onChange={(event) => setField(field.id, { unit: event.target.value })}
                  />
                </FieldLabel>
              )}
            </Stack>
            {progress && (
              <Stack direction="column" gap="3">
                <Select
                  showLabel
                  aria-label={`${draft.name}, it is`}
                  items={PROGRESS_KIND_OPTIONS}
                  value={progress.kind}
                  onChange={(kind) =>
                    setField(field.id, {
                      progress: { ...progress, kind: kind === 'total' ? 'total' : 'latest' },
                    })
                  }
                />
                <Stack gap="4" wrap="wrap">
                  {(['start', 'target'] as const).map((edge) => (
                    <TrackerFieldInput
                      key={edge}
                      kind={field.kind === 'pair' ? 'number' : field.kind}
                      unit={unit}
                      label={edge === 'start' ? 'Starting at' : 'Aiming for'}
                      value={{ value: progress[edge], right: null }}
                      invalid={problem !== null}
                      onChange={(next) =>
                        setField(field.id, { progress: { ...progress, [edge]: next.value } })
                      }
                    />
                  ))}
                </Stack>
              </Stack>
            )}
          </Stack>
        );
      })}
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
          Save tracker
        </Button>
      </Stack>
    </Stack>
  );
}
