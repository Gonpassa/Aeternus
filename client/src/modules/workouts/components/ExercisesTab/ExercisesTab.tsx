import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import type { WorkoutPlan } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Chip } from '../../../../atoms/Chip/Chip.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { useCreateExercise } from '../../api/workoutHooks.ts';
import { planChip } from '../../utils/planChip.ts';
import { routinesUsing, sortedExercises } from '../../utils/planUsage.ts';
import { ExerciseForm } from '../ExerciseForm/ExerciseForm.tsx';

// The library A to Z: each exercise with its plan chip and a chip per routine using it. Offered
// when you swap during a workout, so one in no routine is still worth keeping.
export function ExercisesTab({ plan }: { plan: WorkoutPlan }) {
  const [making, setMaking] = useState(false);
  const create = useCreateExercise();
  const count = plan.exercises.length;

  return (
    <Stack direction="column" gap="3">
      <Stack align="center" justify="space-between" gap="3">
        <Text variant="muted">
          {count} {count === 1 ? 'exercise' : 'exercises'}
        </Text>
        {!making && <Button onClick={() => setMaking(true)}>New exercise</Button>}
      </Stack>
      {making && (
        <Card>
          <ExerciseForm
            pending={create.isPending}
            onSubmit={async (input) => {
              await create.mutateAsync(input);
              setMaking(false);
            }}
            onCancel={() => setMaking(false)}
          />
        </Card>
      )}
      <Card padding="none">
        <Stack as="ul" direction="column" m="0" p="0" listStyleType="none">
          {sortedExercises(plan.exercises).map((exercise, index) => {
            const used = routinesUsing(plan, exercise.id);
            return (
              <li key={exercise.id}>
                <Stack
                  asChild
                  display="flex"
                  flexDirection="column"
                  gap="1.5"
                  px="4"
                  py="3"
                  borderTopWidth={index ? '1px' : 0}
                  borderColor="line"
                  _hover={{ bg: 'subtle' }}
                >
                  <Link
                    to="/workouts/exercises/$exerciseId"
                    params={{ exerciseId: String(exercise.id) }}
                    search={{}}
                  >
                    <Text textStyle="cardTitle" color="ink">
                      {exercise.name}
                    </Text>
                    <Stack gap="2" wrap="wrap" align="center">
                      <Chip>{planChip(exercise)}</Chip>
                      {used.length === 0 && <Chip>Not in a routine</Chip>}
                      {used.map((routine) => (
                        <Chip key={routine.id}>{routine.name}</Chip>
                      ))}
                    </Stack>
                  </Link>
                </Stack>
              </li>
            );
          })}
        </Stack>
      </Card>
    </Stack>
  );
}
