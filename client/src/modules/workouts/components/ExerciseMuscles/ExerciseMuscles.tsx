import { useState } from 'react';
import type { Exercise, MuscleId } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { useUpdateExercise } from '../../api/workoutHooks.ts';
import {
  MUSCLE_IDS,
  exerciseRows,
  musclesFor,
  musclesOf,
  nextState,
  statesOf,
  type MuscleState,
} from '../../utils/muscles.ts';
import { BodyFigure } from '../BodyFigure/BodyFigure.tsx';
import { MuscleLists } from '../MuscleLists/MuscleLists.tsx';

const LINE: Record<MuscleState, string> = {
  main: 'Main muscle',
  helps: 'Helps',
  rest: 'Not used',
};

export interface ExerciseMusclesProps {
  exercise: Exercise;
  figureHeight: number;
  // In the right column the figure stays at the top while the lists scroll under it.
  pinFigure?: boolean;
}

// The muscles one exercise works, on the figure and in lists, and the way to change them.
export function ExerciseMuscles({
  exercise,
  figureHeight,
  pinFigure = false,
}: ExerciseMusclesProps) {
  const update = useUpdateExercise();
  const [draft, setDraft] = useState<Record<MuscleId, MuscleState> | null>(null);
  const [focused, setFocused] = useState<MuscleId | null>(null);
  const muscles = musclesFor(exercise);
  const states = draft ?? statesOf(muscles);

  const cycle = (id: MuscleId) =>
    setDraft((current) => (current ? { ...current, [id]: nextState(current[id]) } : current));

  const save = async () => {
    if (!draft) return;
    await update.mutateAsync({ id: exercise.id, muscles: musclesOf(draft) });
    setDraft(null);
  };

  const rows = draft
    ? [
        {
          label: 'Every muscle',
          state: 'rest' as const,
          ids: MUSCLE_IDS,
          stateOf: (id: MuscleId) => draft[id],
        },
      ]
    : exerciseRows(muscles);

  return (
    <Card>
      <Stack align="center" justify="space-between" gap="2" mb="3">
        <Heading as="h2" variant="card">
          Muscles
        </Heading>
        {!draft && (
          <Button variant="ghost" onClick={() => setDraft(statesOf(muscles))}>
            Change muscles
          </Button>
        )}
      </Stack>
      {draft && (
        <Text variant="muted" mb="3">
          Tap a muscle: once for main, again for helps, a third time to clear.
        </Text>
      )}
      <Stack
        direction="column"
        position={pinFigure ? { base: 'static', lg: 'sticky' } : 'static'}
        top="0"
        zIndex="1"
        bg="surface"
        pb="3"
      >
        <BodyFigure
          states={states}
          height={figureHeight}
          describe={(id) => LINE[states[id]]}
          focusedId={focused}
          editable={draft !== null}
          onCycle={cycle}
        />
      </Stack>
      <MuscleLists
        rows={rows}
        onFocusMuscle={setFocused}
        onPressMuscle={draft ? cycle : undefined}
      />
      {draft && (
        <Stack gap="2" mt="4">
          <Button
            variant="default"
            loading={update.isPending}
            onClick={() => save().catch(() => undefined)}
          >
            Save muscles
          </Button>
          <Button variant="outline" onClick={() => setDraft(null)}>
            Cancel
          </Button>
        </Stack>
      )}
    </Card>
  );
}
