import type { MuscleId, Routine, WorkoutPlan } from '@nee3/shared-types';
import { Card } from '../../../../../atoms/Card/Card.tsx';
import { Dot } from '../../../../../atoms/Dot/Dot.tsx';
import { Heading } from '../../../../../atoms/Heading/Heading.tsx';
import { Stack } from '../../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../../atoms/Text/Text.tsx';
import { planMuscles, type MuscleState } from '../../../utils/muscles.ts';
import { BodyFigure } from '../../BodyFigure/BodyFigure.tsx';

const KEY: { state: Exclude<MuscleState, 'rest'>; label: string }[] = [
  { state: 'main', label: 'Main work' },
  { state: 'helps', label: 'Helps' },
];

// The muscles Start on this routine would work. It follows the first card's routine, never the
// one the pointer is over in the list.
export function RoutineMuscles({ plan, routine }: { plan: WorkoutPlan; routine: Routine }) {
  const states = Object.fromEntries(
    planMuscles(plan, routine.id).map((muscle) => [muscle.id, muscle.state]),
  ) as Record<MuscleId, MuscleState>;
  return (
    <Card>
      <Heading as="h2" variant="card" mb="3">
        Muscles in {routine.name}
      </Heading>
      <BodyFigure states={states} height={280} />
      <Stack gap="4" justify="center" mt="3">
        {KEY.map(({ state, label }) => (
          <Stack key={state} align="center" gap="1.5">
            <Dot
              size="2.5"
              color={`muscle.${state}`}
              border="1px solid"
              borderColor={`muscle.${state}Line`}
            />
            <Text as="span" variant="muted" textStyle="label">
              {label}
            </Text>
          </Stack>
        ))}
      </Stack>
    </Card>
  );
}
