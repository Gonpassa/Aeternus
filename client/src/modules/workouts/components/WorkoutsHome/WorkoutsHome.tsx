import { useState } from 'react';
import type { Routine } from '@nee3/shared-types';
import { Link } from '@tanstack/react-router';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { LoadingGate } from '../../../../atoms/LoadingGate/LoadingGate.tsx';
import { PageContainer } from '../../../../atoms/PageContainer/PageContainer.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { DiscardDialog } from '../DiscardDialog/DiscardDialog.tsx';
import { useWorkoutChoice } from '../../hooks/useWorkoutChoice.ts';

export function WorkoutsHome() {
  const { loading, plan, choice, startRoutine, openRoutine, replaceOpen } = useWorkoutChoice();
  const [replacing, setReplacing] = useState<Routine | null>(null);
  return (
    <PageContainer maxW="sm" centered>
      <Heading as="h1" variant="page" mb="4">
        Workouts
      </Heading>
      {loading && <LoadingGate />}
      {!loading && !choice && (
        <Stack direction="column" gap="3" align="flex-start">
          <Text variant="muted">You have no routines yet. Add them on the plan page.</Text>
          <Button asChild>
            <Link to="/workouts/plan">Your plan</Link>
          </Button>
        </Stack>
      )}
      {choice?.routine && (
        <Stack direction="column" gap="4">
          <Card>
            <Stack direction="column" gap="3">
              <Text variant="eyebrow" color="muted">
                {choice.resuming ? 'Left open' : 'Next up'}
              </Text>
              <Heading as="h2" variant="card">
                {choice.routine.name}
              </Heading>
              <Button
                alignSelf="flex-start"
                disabled={choice.routine.slots.length === 0}
                onClick={choice.start}
              >
                {choice.resuming ? 'Resume' : 'Start'}
              </Button>
            </Stack>
          </Card>
          {choice.others.map((routine) => (
            <Card key={routine.id}>
              <Stack align="center" justify="space-between" gap="3">
                <Text as="span" fontWeight="semibold">
                  {routine.name}
                </Text>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={routine.slots.length === 0}
                  onClick={() => (openRoutine ? setReplacing(routine) : startRoutine(routine))}
                >
                  Start
                </Button>
              </Stack>
            </Card>
          ))}
        </Stack>
      )}
      {replacing && openRoutine && (
        <DiscardDialog
          title="Start another workout?"
          message={`Discard the open ${openRoutine.name} workout and start ${replacing.name}? Its logged sets are deleted.`}
          confirmLabel="Discard and start"
          loading={replaceOpen.loading}
          failed={replaceOpen.failed}
          onClose={() => {
            replaceOpen.reset();
            setReplacing(null);
          }}
          onConfirm={() => replaceOpen.run(replacing)}
        />
      )}
      {plan && (
        <Stack direction="row" gap="2" mt="6">
          <Button asChild variant="ghost">
            <Link to="/workouts/plan">Your plan</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link to="/workouts/history">Past workouts</Link>
          </Button>
        </Stack>
      )}
    </PageContainer>
  );
}
