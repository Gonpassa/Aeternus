import { useState, type FormEvent } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { requireAuth } from '../../auth/requireAuth.ts';
import { Button } from '../../atoms/Button/Button.tsx';
import { Heading } from '../../atoms/Heading/Heading.tsx';
import { Input } from '../../atoms/Input/Input.tsx';
import { LoadingGate } from '../../atoms/LoadingGate/LoadingGate.tsx';
import { PageContainer } from '../../atoms/PageContainer/PageContainer.tsx';
import { Stack } from '../../atoms/Stack/Stack.tsx';
import { Text } from '../../atoms/Text/Text.tsx';
import { useCreateRoutine, useWorkoutPlan } from '../../modules/workouts/api/workoutHooks.ts';
import { ExerciseLibrary } from '../../modules/workouts/components/ExerciseLibrary/ExerciseLibrary.tsx';
import { PlanFileLoader } from '../../modules/workouts/components/PlanFileLoader/PlanFileLoader.tsx';
import { RoutineCard } from '../../modules/workouts/components/RoutineCard/RoutineCard.tsx';

function WorkoutPlanPage() {
  const plan = useWorkoutPlan();
  const createRoutine = useCreateRoutine();
  const [name, setName] = useState('');

  const addRoutine = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    try {
      await createRoutine.mutateAsync(trimmed);
      setName('');
    } catch {
      // The hook has toasted the server's reason; the typed name stays.
    }
  };

  return (
    <PageContainer maxW="4xl" centered>
      <Heading as="h1" variant="page" mb="2">
        Your plan
      </Heading>
      <Text variant="muted" mb="6">
        Routines take turns in the order below, with no weekday.
      </Text>

      {plan.isPending && <LoadingGate minH="30vh" />}
      {plan.isError && <Text variant="muted">Your plan could not be loaded.</Text>}
      {plan.data && (
        <Stack direction="column" gap="8">
          <Stack direction="column" gap="3">
            <Heading as="h2" variant="section">
              Routines
            </Heading>
            {plan.data.routines.length === 0 && (
              <Stack direction="column" gap="2" align="start">
                <Text variant="muted">No routines yet.</Text>
                <PlanFileLoader />
              </Stack>
            )}
            {plan.data.routines.map((routine) => (
              <RoutineCard
                key={routine.id}
                routine={routine}
                routineIds={plan.data.routines.map((other) => other.id)}
                exercises={plan.data.exercises}
              />
            ))}
            <Stack as="form" align="end" gap="2" onSubmit={addRoutine}>
              <Input
                aria-label="New routine name"
                placeholder="New routine name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={120}
              />
              <Button type="submit" disabled={createRoutine.isPending}>
                Add routine
              </Button>
            </Stack>
          </Stack>
          <ExerciseLibrary exercises={plan.data.exercises} />
        </Stack>
      )}
    </PageContainer>
  );
}

export const Route = createFileRoute('/workouts/plan')({
  component: WorkoutPlanPage,
  beforeLoad: ({ context, location }) => requireAuth(context.queryClient)({ location }),
});
