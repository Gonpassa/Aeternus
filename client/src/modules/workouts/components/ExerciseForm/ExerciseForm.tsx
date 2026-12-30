import { useState, type FormEvent } from 'react';
import type { Exercise, ExerciseInput, ExerciseKind } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Checkbox } from '../../../../atoms/Checkbox/Checkbox.tsx';
import { FieldLabel } from '../../../../atoms/FieldLabel/FieldLabel.tsx';
import { Input } from '../../../../atoms/Input/Input.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Stepper } from '../../../../atoms/Stepper/Stepper.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { Textarea } from '../../../../atoms/Textarea/Textarea.tsx';
import {
  ToggleButtonGroup,
  ToggleButtonGroupItem,
} from '../../../../atoms/ToggleButtonGroup/ToggleButtonGroup.tsx';

const KINDS: { value: ExerciseKind; label: string }[] = [
  { value: 'weight and reps', label: 'Weight and reps' },
  { value: 'reps', label: 'Reps only' },
  { value: 'hold', label: 'Hold' },
];

const WEIGHT_STEP = 5;

// One form adds an Exercise and edits one. A blank weight is saved as null, which the workout
// screen asks for the first time. Only a weight and reps exercise has a weight, an each flag
// or a way to go up on its own; the other kinds hide them rather than store a value the server
// would refuse. The range's two ends are kept in order as they change.
export function ExerciseForm({
  exercise,
  onSubmit,
  onCancel,
  pending,
  submitLabel = exercise ? 'Save exercise' : 'Add exercise',
}: {
  exercise?: Exercise;
  onSubmit: (input: ExerciseInput) => Promise<unknown>;
  onCancel?: () => void;
  pending: boolean;
  submitLabel?: string;
}) {
  const [name, setName] = useState(exercise?.name ?? '');
  const [kind, setKind] = useState<ExerciseKind>(exercise?.kind ?? 'weight and reps');
  const [sets, setSets] = useState(exercise?.sets ?? 3);
  const [oneSide, setOneSide] = useState(exercise?.oneSideAtATime ?? false);
  const [setsRight, setSetsRight] = useState(exercise?.setsRight ?? exercise?.sets ?? 3);
  const [min, setMin] = useState(exercise?.range.min ?? 8);
  const [max, setMax] = useState(exercise?.range.max ?? 8);
  const [weight, setWeight] = useState<number | null>(exercise?.weight ?? null);
  const [target, setTarget] = useState<number | null>(exercise?.targetWeight ?? null);
  const [each, setEach] = useState(exercise?.weightIsEach ?? false);
  const [goesUp, setGoesUp] = useState(exercise?.goesUpOnItsOwn ?? false);
  const [note, setNote] = useState(exercise?.note ?? '');
  const lifts = kind === 'weight and reps';
  const unit = kind === 'hold' ? 'Seconds' : 'Reps';

  const changeMin = (next: number) => {
    setMin(next);
    if (next > max) setMax(next);
  };
  const changeMax = (next: number) => {
    setMax(next);
    if (next < min) setMin(next);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await onSubmit({
        name,
        kind,
        sets,
        oneSideAtATime: oneSide,
        setsRight: oneSide ? setsRight : null,
        range: { min, max },
        weight: lifts ? weight : null,
        targetWeight: lifts ? target : null,
        weightIsEach: lifts && each,
        goesUpOnItsOwn: lifts && goesUp,
        note,
      });
    } catch {
      // The hook has toasted the server's reason; the typed values stay.
    }
  };

  return (
    <Stack as="form" direction="column" gap="4" onSubmit={submit} aria-label="Exercise">
      <FieldLabel>
        Name
        <Input value={name} onChange={(event) => setName(event.target.value)} maxLength={120} />
      </FieldLabel>
      <Stack direction="column" gap="1.5">
        <Text textStyle="label">Kind</Text>
        <ToggleButtonGroup
          aria-label="Kind"
          value={kind}
          onChange={(value) => setKind(value as ExerciseKind)}
        >
          <Stack gap="2" wrap="wrap">
            {KINDS.map((option) => (
              <ToggleButtonGroupItem key={option.value} value={option.value}>
                {option.label}
              </ToggleButtonGroupItem>
            ))}
          </Stack>
        </ToggleButtonGroup>
      </Stack>
      <Checkbox checked={oneSide} onChange={setOneSide}>
        One side at a time
      </Checkbox>
      <Stack direction="column" gap="1.5">
        <Text textStyle="label">{oneSide ? 'Left sets' : 'Sets'}</Text>
        <Stepper
          aria-label={oneSide ? 'Left sets' : 'Sets'}
          value={sets}
          min={1}
          max={10}
          onChange={(value) => setSets(value ?? sets)}
        />
      </Stack>
      {oneSide && (
        <Stack direction="column" gap="1.5">
          <Text textStyle="label">Right sets</Text>
          <Stepper
            aria-label="Right sets"
            value={setsRight}
            min={1}
            max={10}
            onChange={(value) => setSetsRight(value ?? setsRight)}
          />
        </Stack>
      )}
      <Stack direction="column" gap="1.5">
        <Text textStyle="label">{unit} from</Text>
        <Stepper
          aria-label={`${unit} from`}
          value={min}
          onChange={(value) => changeMin(value ?? min)}
        />
      </Stack>
      <Stack direction="column" gap="1.5">
        <Text textStyle="label">{unit} to</Text>
        <Stepper
          aria-label={`${unit} to`}
          value={max}
          onChange={(value) => changeMax(value ?? max)}
        />
      </Stack>
      {lifts && (
        <>
          <Stack direction="column" gap="1.5">
            <Text textStyle="label">Weight in lb</Text>
            <Stepper
              aria-label="Weight"
              value={weight}
              min={0}
              max={2000}
              step={WEIGHT_STEP}
              allowEmpty
              decimal
              placeholder="Ask"
              unit="lb"
              onChange={setWeight}
            />
            <Text variant="muted" textStyle="label">
              Leave it empty to be asked the first time.
            </Text>
          </Stack>
          <Stack direction="column" gap="1.5">
            <Text textStyle="label">Target weight in lb</Text>
            <Stepper
              aria-label="Target weight"
              value={target}
              min={0}
              max={2000}
              step={WEIGHT_STEP}
              allowEmpty
              decimal
              placeholder="None"
              unit="lb"
              onChange={setTarget}
            />
            <Text variant="muted" textStyle="label">
              Draws a dashed line on the progress graph. Leave it empty for none.
            </Text>
          </Stack>
          <Checkbox checked={each} onChange={setEach}>
            Each hand
          </Checkbox>
          <Checkbox checked={goesUp} onChange={setGoesUp}>
            Goes up {WEIGHT_STEP} lb on its own
          </Checkbox>
        </>
      )}
      <FieldLabel>
        Note
        <Textarea value={note} onChange={(event) => setNote(event.target.value)} rows={2} />
      </FieldLabel>
      <Stack gap="2">
        <Button type="submit" disabled={pending}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </Stack>
    </Stack>
  );
}
