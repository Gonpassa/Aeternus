import { useState, type FormEvent } from 'react';
import {
  EXERCISE_KINDS,
  type Exercise,
  type ExerciseInput,
  type ExerciseKind,
} from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Checkbox } from '../../../../atoms/Checkbox/Checkbox.tsx';
import { FieldLabel } from '../../../../atoms/FieldLabel/FieldLabel.tsx';
import { Input } from '../../../../atoms/Input/Input.tsx';
import { Select } from '../../../../atoms/Select/Select.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Textarea } from '../../../../atoms/Textarea/Textarea.tsx';

const KIND_ITEMS = EXERCISE_KINDS.map((kind) => ({
  value: kind,
  label: { 'weight and reps': 'Weight and reps', reps: 'Reps only', hold: 'Hold (seconds)' }[kind],
}));

const toNumber = (text: string): number => (text.trim() === '' ? NaN : Number(text));

// One form adds an Exercise and edits one. A blank weight is saved as null, which the workout
// screen asks for the first time. Only a weight and reps exercise has a weight, an each flag
// or a way to go up on its own; the other kinds hide them rather than store a value the server
// would refuse.
export function ExerciseForm({
  exercise,
  onSubmit,
  onCancel,
  pending,
}: {
  exercise?: Exercise;
  onSubmit: (input: ExerciseInput) => Promise<unknown>;
  onCancel?: () => void;
  pending: boolean;
}) {
  const [name, setName] = useState(exercise?.name ?? '');
  const [kind, setKind] = useState<ExerciseKind>(exercise?.kind ?? 'weight and reps');
  const [sets, setSets] = useState(String(exercise?.sets ?? 3));
  const [oneSide, setOneSide] = useState(exercise?.oneSideAtATime ?? false);
  const [setsRight, setSetsRight] = useState(String(exercise?.setsRight ?? exercise?.sets ?? 3));
  const [min, setMin] = useState(String(exercise?.range.min ?? 8));
  const [max, setMax] = useState(String(exercise?.range.max ?? 8));
  const [weight, setWeight] = useState(exercise?.weight == null ? '' : String(exercise.weight));
  const [each, setEach] = useState(exercise?.weightIsEach ?? false);
  const [goesUp, setGoesUp] = useState(exercise?.goesUpOnItsOwn ?? false);
  const [note, setNote] = useState(exercise?.note ?? '');
  const lifts = kind === 'weight and reps';

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await onSubmit({
        name,
        kind,
        sets: toNumber(sets),
        oneSideAtATime: oneSide,
        setsRight: oneSide ? toNumber(setsRight) : null,
        range: { min: toNumber(min), max: toNumber(max) },
        weight: lifts && weight.trim() !== '' ? toNumber(weight) : null,
        weightIsEach: lifts && each,
        goesUpOnItsOwn: lifts && goesUp,
        note,
      });
      if (!exercise) {
        setName('');
        setNote('');
        setWeight('');
      }
    } catch {
      // The hook has toasted the server's reason; the typed values stay.
    }
  };

  return (
    <Stack as="form" direction="column" gap="3" onSubmit={submit} aria-label="Exercise">
      <FieldLabel>
        Name
        <Input value={name} onChange={(event) => setName(event.target.value)} maxLength={120} />
      </FieldLabel>
      <Select
        aria-label="Kind"
        showLabel
        items={KIND_ITEMS}
        value={kind}
        onChange={(value) => setKind(value as ExerciseKind)}
      />
      <Stack gap="3" wrap="wrap">
        <FieldLabel flex="1" minW="20">
          {oneSide ? 'Left sets' : 'Sets'}
          <Input type="number" min={1} value={sets} onChange={(e) => setSets(e.target.value)} />
        </FieldLabel>
        {oneSide && (
          <FieldLabel flex="1" minW="20">
            Right sets
            <Input
              type="number"
              min={1}
              value={setsRight}
              onChange={(e) => setSetsRight(e.target.value)}
            />
          </FieldLabel>
        )}
        <FieldLabel flex="1" minW="20">
          {kind === 'hold' ? 'Seconds from' : 'Reps from'}
          <Input type="number" min={1} value={min} onChange={(e) => setMin(e.target.value)} />
        </FieldLabel>
        <FieldLabel flex="1" minW="20">
          {kind === 'hold' ? 'Seconds to' : 'Reps to'}
          <Input type="number" min={1} value={max} onChange={(e) => setMax(e.target.value)} />
        </FieldLabel>
      </Stack>
      <Checkbox checked={oneSide} onChange={setOneSide}>
        One side at a time
      </Checkbox>
      {lifts && (
        <>
          <FieldLabel>
            Weight in lb (leave empty to be asked the first time)
            <Input
              type="number"
              min={0}
              step="any"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
            />
          </FieldLabel>
          <Checkbox checked={each} onChange={setEach}>
            Weight is for each hand (dumbbells)
          </Checkbox>
          <Checkbox checked={goesUp} onChange={setGoesUp}>
            Goes up on its own
          </Checkbox>
        </>
      )}
      <FieldLabel>
        Note
        <Textarea value={note} onChange={(event) => setNote(event.target.value)} rows={2} />
      </FieldLabel>
      <Stack gap="2">
        <Button type="submit" disabled={pending}>
          {exercise ? 'Save exercise' : 'Add exercise'}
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
