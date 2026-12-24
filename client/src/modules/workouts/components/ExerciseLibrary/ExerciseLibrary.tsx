import { useState } from 'react';
import type { Exercise } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { useCreateExercise, useUpdateExercise } from '../../api/workoutHooks.ts';
import { summarizeExercise } from '../../utils/exerciseSummary.ts';
import { ExerciseForm } from '../ExerciseForm/ExerciseForm.tsx';

// The library: every Exercise once, whichever Routines use it, so its weight is kept in one
// place. Editing opens the form in place.
export function ExerciseLibrary({ exercises }: { exercises: Exercise[] }) {
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const create = useCreateExercise();
  const update = useUpdateExercise();

  return (
    <Stack direction="column" gap="3">
      <Stack align="center" justify="space-between">
        <Heading as="h2" variant="section">
          Exercises
        </Heading>
        {editing !== 'new' && <Button onClick={() => setEditing('new')}>Add an exercise</Button>}
      </Stack>
      {editing === 'new' && (
        <Card>
          <ExerciseForm
            pending={create.isPending}
            onSubmit={async (input) => {
              await create.mutateAsync(input);
              setEditing(null);
            }}
            onCancel={() => setEditing(null)}
          />
        </Card>
      )}
      {exercises.length === 0 && <Text variant="muted">No exercises yet.</Text>}
      {exercises.map((exercise) => (
        <Card key={exercise.id}>
          {editing === exercise.id ? (
            <ExerciseForm
              exercise={exercise}
              pending={update.isPending}
              onSubmit={async (input) => {
                await update.mutateAsync({ id: exercise.id, ...input });
                setEditing(null);
              }}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <Stack align="center" justify="space-between" gap="3">
              <Stack direction="column" gap="1">
                <Text fontWeight="medium">{exercise.name}</Text>
                <Text textStyle="label" color="muted">
                  {summarizeExercise(exercise)}
                  {exercise.goesUpOnItsOwn ? ' · goes up on its own' : ''}
                </Text>
                {exercise.note && (
                  <Text textStyle="label" color="muted">
                    {exercise.note}
                  </Text>
                )}
              </Stack>
              <Button
                variant="outline"
                size="sm"
                aria-label={`Edit ${exercise.name}`}
                onClick={() => setEditing(exercise.id)}
              >
                Edit
              </Button>
            </Stack>
          )}
        </Card>
      ))}
    </Stack>
  );
}
