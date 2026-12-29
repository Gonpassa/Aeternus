import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { LoadingGate } from '../../../../atoms/LoadingGate/LoadingGate.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { SideColumnLayout } from '../../../../atoms/SideColumnLayout/SideColumnLayout.tsx';
import { Tab } from '../../../../atoms/Tab/Tab.tsx';
import { Tabs } from '../../../../atoms/Tabs/Tabs.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { breakpoints } from '../../../../styling/breakpoints.ts';
import { useMediaQuery } from '../../../../styling/useMediaQuery.ts';
import { useWorkoutPlan } from '../../api/workoutHooks.ts';
import { ExercisesTab } from '../ExercisesTab/ExercisesTab.tsx';
import { PlanMuscles } from '../PlanMuscles/PlanMuscles.tsx';
import { RoutinesTab } from '../RoutinesTab/RoutinesTab.tsx';

export type PlanTab = 'routines' | 'exercises';

// The plan, one column on a phone, with the muscles at the bottom, and beside the muscles from 1024px: routines in turn order, and the library.
// The tab lives in the address so coming back from an exercise lands on the same one.
export function PlanPage({
  tab,
  onTabChange,
}: {
  tab: PlanTab;
  onTabChange: (tab: PlanTab) => void;
}) {
  const plan = useWorkoutPlan();
  const [editing, setEditing] = useState(false);
  const wide = useMediaQuery(breakpoints.from('lg'));
  const muscles = plan.data && (
    <PlanMuscles plan={plan.data} figureHeight={wide ? 280 : 300} pinFigure={wide} />
  );

  return (
    <SideColumnLayout aside={wide ? muscles : undefined}>
      <Stack direction="column" gap="4">
        <Stack direction="column" gap="1">
          <Link to="/workouts">
            <Text as="span" variant="muted">
              ‹ Workouts
            </Text>
          </Link>
          <Heading as="h1" variant="page">
            Your plan
          </Heading>
          <Text variant="muted">Routines take turns in this order.</Text>
        </Stack>
        <Stack align="center" justify="space-between" gap="3">
          <Tabs
            value={tab}
            onChange={(value) => onTabChange(value as PlanTab)}
            aria-label="Plan sections"
          >
            <Tab value="routines" label="Routines" />
            <Tab value="exercises" label="Exercises" />
          </Tabs>
          {tab === 'routines' && plan.data && plan.data.routines.length > 0 && (
            <Button variant="ghost" onClick={() => setEditing((current) => !current)}>
              {editing ? 'Done' : 'Edit'}
            </Button>
          )}
        </Stack>
        {plan.isPending && <LoadingGate minH="30vh" />}
        {plan.isError && <Text variant="muted">Your plan could not be loaded.</Text>}
        {plan.data && tab === 'routines' && <RoutinesTab plan={plan.data} editing={editing} />}
        {plan.data && tab === 'exercises' && <ExercisesTab plan={plan.data} />}
        {!wide && muscles}
      </Stack>
    </SideColumnLayout>
  );
}
