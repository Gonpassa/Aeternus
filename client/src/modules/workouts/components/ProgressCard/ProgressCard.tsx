import type { Exercise } from '@nee3/shared-types';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { useExerciseProgress } from '../../api/historyHooks.ts';
import { buildProgress } from '../../utils/progressSeries.ts';
import { ProgressGraph } from '../ProgressGraph/ProgressGraph.tsx';

const NOUNS: Record<Exercise['kind'], string> = {
  'weight and reps': 'Weight progress',
  reps: 'Reps progress',
  hold: 'Hold progress',
};

// An exercise's history as a graph, under its usage line. It shows nothing until the exercise
// has a finished workout.
export function ProgressCard({ exercise }: { exercise: Exercise }) {
  const progress = useExerciseProgress(exercise.id);
  const shown = buildProgress(exercise, progress.data ?? []);
  if (shown.series.length === 0) return null;
  return (
    <Card>
      <Stack direction="column" gap="3">
        <Heading as="h2" variant="card">
          Progress
        </Heading>
        <ProgressGraph progress={shown} label={NOUNS[exercise.kind]} />
      </Stack>
    </Card>
  );
}
