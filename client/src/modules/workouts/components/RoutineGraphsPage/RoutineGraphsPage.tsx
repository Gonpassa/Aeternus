import { Link } from '@tanstack/react-router';
import type { Exercise, Routine } from '@nee3/shared-types';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { LoadingGate } from '../../../../atoms/LoadingGate/LoadingGate.tsx';
import { PageContainer } from '../../../../atoms/PageContainer/PageContainer.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { breakpoints } from '../../../../styling/breakpoints.ts';
import { useMediaQuery } from '../../../../styling/useMediaQuery.ts';
import { useExerciseProgress } from '../../api/historyHooks.ts';
import { useWorkoutPlan } from '../../api/workoutHooks.ts';
import { planChip } from '../../utils/planChip.ts';
import { buildProgress, startedNowText, valueText } from '../../utils/progressSeries.ts';
import { ProgressGraph } from '../ProgressGraph/ProgressGraph.tsx';

// One slot of the routine: the exercise's whole history as a compact line, opening its page.
function ExerciseGraphCard({ exercise, routine }: { exercise: Exercise; routine: Routine }) {
  const progress = useExerciseProgress(exercise.id);
  const shown = buildProgress(exercise, progress.data ?? []);
  return (
    <Link
      to="/workouts/exercises/$exerciseId"
      params={{ exerciseId: String(exercise.id) }}
      search={{ routine: routine.id }}
      style={{ display: 'block', height: '100%' }}
    >
      <Card h="100%">
        <Stack direction="column" gap="2">
          <Text textStyle="cardTitle" fontWeight="500" color="ink">
            {exercise.name}
          </Text>
          <Text variant="muted" textStyle="label">
            {planChip(exercise, false)}
          </Text>
          {progress.isPending && <LoadingGate minH="16" />}
          {progress.isError && <Text variant="muted">Its progress could not be loaded.</Text>}
          {progress.data && shown.series.length === 0 && (
            <Text variant="muted">No workouts yet</Text>
          )}
          {shown.series.length > 0 && (
            <>
              <Text>{startedNowText(shown)}</Text>
              {shown.next !== null && (
                <Text color="inkBlue" textStyle="label">
                  Next {valueText(shown.next, shown.unit)}
                </Text>
              )}
              <ProgressGraph variant="compact" progress={shown} label={exercise.name} />
            </>
          )}
        </Stack>
      </Card>
    </Link>
  );
}

// A routine's exercises, each graphed from its first workout to now. Read from the network like
// Past workouts; no graphs live on Past workouts itself.
export function RoutineGraphsPage({ routineId }: { routineId: number }) {
  const plan = useWorkoutPlan();
  const desktop = useMediaQuery(breakpoints.from('lg'));
  const routine = plan.data?.routines.find((one) => one.id === routineId);
  return (
    <PageContainer maxW={desktop ? '760px' : 'sm'} centered>
      <Stack direction="column" gap="4">
        <Link to="/workouts/plan">‹ Your plan</Link>
        {plan.isPending && <LoadingGate />}
        {plan.isError && <Text variant="muted">Your plan could not be loaded.</Text>}
        {plan.data && !routine && <Text variant="muted">This routine is not in your plan.</Text>}
        {plan.data && routine && (
          <>
            <Stack direction="column" gap="1">
              <Heading as="h1" variant="page">
                {routine.name}
              </Heading>
              <Text variant="muted">Each exercise from its first workout to now.</Text>
            </Stack>
            {routine.slots.length === 0 && (
              <Text variant="muted">No exercises in this routine.</Text>
            )}
            <Stack
              as="ul"
              m="0"
              p="0"
              listStyleType="none"
              display="grid"
              gap="3"
              gridTemplateColumns={desktop ? 'repeat(2, minmax(0, 1fr))' : '1fr'}
            >
              {routine.slots.map((slot) => {
                const exercise = plan.data.exercises.find((one) => one.id === slot.exerciseId);
                return exercise ? (
                  <li key={slot.id}>
                    <ExerciseGraphCard exercise={exercise} routine={routine} />
                  </li>
                ) : null;
              })}
            </Stack>
          </>
        )}
      </Stack>
    </PageContainer>
  );
}
