import { useState } from 'react';
import type { Exercise, WorkoutSide } from '@nee3/shared-types';
import { ArrowLeftRight } from 'lucide-react';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Chip } from '../../../../atoms/Chip/Chip.tsx';
import { IconButton } from '../../../../atoms/IconButton/IconButton.tsx';
import { Input } from '../../../../atoms/Input/Input.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { summarizeExercise } from '../../utils/exerciseSummary.ts';
import { belowRange, setKey, setRows, type ActiveWorkout } from '../../utils/workoutLogic.ts';
import { SetCircle, type SetCircleState } from '../SetCircle/SetCircle.tsx';

const SIDE_LETTER: Record<WorkoutSide, 'L' | 'R' | undefined> = {
  both: undefined,
  left: 'L',
  right: 'R',
};

// A weight and reps lift with no weight is asked for the first time it is done.
function WeightPrompt({ onSave }: { onSave: (weight: number) => void }) {
  const [text, setText] = useState('');
  const weight = Number(text);
  return (
    <Stack align="center" gap="2">
      <Input
        aria-label="Weight in lb"
        inputMode="decimal"
        placeholder="Weight (lb)"
        value={text}
        onChange={(event) => setText(event.target.value)}
        w="32"
      />
      <Button size="sm" disabled={!(weight > 0)} onClick={() => onSave(weight)}>
        Save weight
      </Button>
    </Stack>
  );
}

export function ExerciseCard({
  exercise,
  active,
  now,
  onTap,
  onSwap,
  onSaveWeight,
}: {
  exercise: Exercise;
  active: ActiveWorkout;
  now: number;
  onTap: (setNumber: number, side: WorkoutSide) => void;
  onSwap: () => void;
  onSaveWeight: (weight: number) => void;
}) {
  const needsWeight = exercise.kind === 'weight and reps' && exercise.weight === null;
  return (
    <Card as="section" aria-label={exercise.name}>
      <Stack direction="column" gap="3">
        <Stack align="center" justify="space-between" gap="2">
          <Text as="h2" textStyle="cardTitle" fontWeight="semibold">
            {exercise.name}
          </Text>
          <IconButton icon={ArrowLeftRight} aria-label={`Swap ${exercise.name}`} onClick={onSwap} />
        </Stack>
        <Stack>
          <Chip>{summarizeExercise(exercise)}</Chip>
        </Stack>
        {exercise.note && <Text variant="muted">{exercise.note}</Text>}
        {needsWeight ? (
          <WeightPrompt onSave={onSaveWeight} />
        ) : (
          <Stack gap="2" wrap="wrap">
            {setRows(exercise).map((row) => (
              <Stack
                key={row.setNumber}
                gap="1"
                px={exercise.oneSideAtATime ? '1.5' : '0'}
                pt={exercise.oneSideAtATime ? '1.5' : '0'}
                bg={exercise.oneSideAtATime ? 'subtle' : undefined}
                borderRadius="full"
              >
                {row.sides.map((side) => {
                  const key = setKey(exercise.id, row.setNumber, side);
                  const logged = active.sets[key];
                  const holding = active.hold?.key === key;
                  let state: SetCircleState = 'empty';
                  let text = '';
                  if (logged) {
                    state = belowRange(exercise, logged.reps) ? 'fewer' : 'full';
                    text = String(logged.reps);
                  } else if (holding && active.hold) {
                    state = 'holding';
                    text = String(
                      Math.max(0, Math.round((now - Date.parse(active.hold.startedAt)) / 1000)),
                    );
                  }
                  const letter = exercise.oneSideAtATime ? SIDE_LETTER[side] : undefined;
                  const unit = exercise.kind === 'hold' ? ' seconds' : ' reps';
                  let status = 'empty';
                  if (state === 'holding') status = `holding, ${text} seconds`;
                  else if (logged) {
                    const note = exercise.kind === 'hold' ? ', below the range' : ', fewer reps';
                    status = `${text}${unit}${state === 'fewer' ? note : ''}`;
                  }
                  return (
                    <SetCircle
                      key={side}
                      state={state}
                      text={text}
                      side={letter}
                      label={`${exercise.name} set ${row.setNumber}${letter ? ` ${letter === 'L' ? 'left' : 'right'}` : ''}: ${status}`}
                      onTap={() => onTap(row.setNumber, side)}
                    />
                  );
                })}
              </Stack>
            ))}
          </Stack>
        )}
      </Stack>
    </Card>
  );
}
