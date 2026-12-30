import { useState } from 'react';
import type { Exercise } from '@nee3/shared-types';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import {
  ToggleButtonGroup,
  ToggleButtonGroupItem,
} from '../../../../atoms/ToggleButtonGroup/ToggleButtonGroup.tsx';
import { useExerciseProgress } from '../../api/historyHooks.ts';
import { buildProgress, type ProgressChoice } from '../../utils/progressSeries.ts';
import { ProgressGraph } from '../ProgressGraph/ProgressGraph.tsx';

const NOUNS: Record<ProgressChoice, string> = {
  weight: 'Weight progress',
  e1rm: 'Estimated one-rep max progress',
};

const NO_WEIGHT_NOUNS: Record<'reps' | 'hold', string> = {
  reps: 'Reps progress',
  hold: 'Hold progress',
};

// An exercise's history as a graph, under its usage line. It shows nothing until the exercise
// has a finished workout. A lift can switch from the weight it was done at to its estimated
// one-rep max, which has no Next step because the plan holds a weight, not a max.
export function ProgressCard({ exercise }: { exercise: Exercise }) {
  const progress = useExerciseProgress(exercise.id);
  const [choice, setChoice] = useState<ProgressChoice>('weight');
  const lifts = exercise.kind === 'weight and reps';
  const shown = buildProgress(exercise, progress.data ?? [], lifts ? choice : 'weight');
  if (shown.series.length === 0) return null;
  const noun = exercise.kind === 'weight and reps' ? NOUNS[choice] : NO_WEIGHT_NOUNS[exercise.kind];
  return (
    <Card>
      <Stack direction="column" gap="3">
        <Heading as="h2" variant="card">
          Progress
        </Heading>
        {lifts && (
          <ToggleButtonGroup
            aria-label="Measure"
            value={choice}
            onChange={(value) => setChoice(value as ProgressChoice)}
          >
            <Stack gap="2" wrap="wrap">
              <ToggleButtonGroupItem value="weight">Weight</ToggleButtonGroupItem>
              <ToggleButtonGroupItem value="e1rm">Estimated one-rep max</ToggleButtonGroupItem>
            </Stack>
          </ToggleButtonGroup>
        )}
        <ProgressGraph progress={shown} label={noun} />
      </Stack>
    </Card>
  );
}
