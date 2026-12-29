import { useState } from 'react';
import type { MuscleId, WorkoutPlan } from '@nee3/shared-types';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { planMuscles, planRows, type MuscleState } from '../../utils/muscles.ts';
import { BodyFigure } from '../BodyFigure/BodyFigure.tsx';
import { MuscleLists } from '../MuscleLists/MuscleLists.tsx';

export interface WorkoutMusclesProps {
  // A plan holding one routine: the one being worked, with the exercises on today's cards.
  plan: WorkoutPlan;
  figureHeight: number;
}

// Every muscle today's routine works, steady through the workout: logging a set changes nothing.
// Only the main muscles are listed so the rest timer under the card stays in view on a short window;
// the helping ones are on the figure.
export function WorkoutMuscles({ plan, figureHeight }: WorkoutMusclesProps) {
  const [focused, setFocused] = useState<MuscleId | null>(null);
  const routine = plan.routines[0];
  const muscles = planMuscles(plan, routine?.id ?? null);
  const byId = new Map(muscles.map((muscle) => [muscle.id, muscle]));

  const describe = (id: MuscleId): string => {
    const muscle = byId.get(id);
    if (muscle?.state === 'main') return `Main in ${muscle.mainIn.join(', ')}`;
    if (muscle?.state === 'helps') return `Helps in ${muscle.helpsIn.join(', ')}`;
    return 'Not worked today';
  };

  return (
    <Card>
      <Text variant="eyebrow" mb="1">
        Today’s routine
      </Text>
      <Heading as="h2" variant="card" mb="3">
        {routine?.name}
      </Heading>
      <Stack direction="column" pb="3">
        <BodyFigure
          states={
            Object.fromEntries(muscles.map((m) => [m.id, m.state])) as Record<MuscleId, MuscleState>
          }
          height={figureHeight}
          describe={describe}
          focusedId={focused}
        />
      </Stack>
      <MuscleLists rows={planRows(muscles).slice(0, 1)} onFocusMuscle={setFocused} />
    </Card>
  );
}
