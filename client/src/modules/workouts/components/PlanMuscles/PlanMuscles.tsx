import { useState } from 'react';
import type { MuscleId, WorkoutPlan } from '@nee3/shared-types';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { ChipButton } from '../../../../atoms/ChipButton/ChipButton.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { planMuscles, planRows, type MuscleState } from '../../utils/muscles.ts';
import { BodyFigure } from '../BodyFigure/BodyFigure.tsx';
import { MuscleLists } from '../MuscleLists/MuscleLists.tsx';

export interface PlanMusclesProps {
  plan: WorkoutPlan;
  figureHeight: number;
  // In the right column the figure stays at the top while the lists scroll under it.
  pinFigure?: boolean;
}

// The muscles the whole plan, or one routine, works and the ones it leaves out.
export function PlanMuscles({ plan, figureHeight, pinFigure = false }: PlanMusclesProps) {
  const [scope, setScope] = useState<number | null>(null);
  const [focused, setFocused] = useState<MuscleId | null>(null);
  // A routine deleted while it is the scope falls back to the whole plan.
  const routine = plan.routines.find((one) => one.id === scope) ?? null;
  const muscles = planMuscles(plan, routine?.id ?? null);
  const byId = new Map(muscles.map((muscle) => [muscle.id, muscle]));

  const describe = (id: MuscleId): string => {
    const muscle = byId.get(id);
    if (muscle?.state === 'main') return `Main in ${muscle.mainIn.join(', ')}`;
    if (muscle?.state === 'helps') return `Helps in ${muscle.helpsIn.join(', ')}`;
    return `Not worked in ${routine ? routine.name : 'your plan'}`;
  };

  const chips: { id: number | null; label: string }[] = [
    { id: null, label: 'Whole plan' },
    ...plan.routines.map((one) => ({ id: one.id, label: one.name })),
  ];

  return (
    <Card>
      <Heading as="h2" variant="card" mb="3">
        {routine ? `Muscles in ${routine.name}` : 'Muscles in your plan'}
      </Heading>
      <Stack wrap="wrap" gap="1.5" mb="3" role="group" aria-label="Muscles scope">
        {chips.map((chip) => {
          const on = (routine?.id ?? null) === chip.id;
          return (
            <ChipButton
              key={chip.id ?? 'whole'}
              aria-pressed={on}
              bg={on ? 'ink' : 'subtle'}
              color={on ? 'canvas' : 'muted'}
              // ChipButton's own hover colours would otherwise light the pressed chip.
              _hover={on ? { bg: 'ink', color: 'canvas' } : { bg: 'line', color: 'ink' }}
              onClick={() => setScope(chip.id)}
            >
              {chip.label}
            </ChipButton>
          );
        })}
      </Stack>
      <Stack
        direction="column"
        position={pinFigure ? { base: 'static', lg: 'sticky' } : 'static'}
        top="0"
        zIndex="1"
        bg="surface"
        pb="3"
      >
        <BodyFigure
          states={
            Object.fromEntries(muscles.map((m) => [m.id, m.state])) as Record<MuscleId, MuscleState>
          }
          height={figureHeight}
          describe={describe}
          focusedId={focused}
        />
      </Stack>
      <MuscleLists rows={planRows(muscles)} onFocusMuscle={setFocused} />
    </Card>
  );
}
