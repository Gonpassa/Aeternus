import { Link } from '@tanstack/react-router';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Chip } from '../../../../atoms/Chip/Chip.tsx';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { useWorkoutChoice } from '../../hooks/useWorkoutChoice.ts';

// The home card: the next routine's name with Start, or Resume while one is open. No numbers
// (ADR 0010).
export function WorkoutsCard() {
  const { loading, choice } = useWorkoutChoice();
  if (loading) return null;
  return (
    <Card p="5">
      <Chip tone="moss" mb="4">
        Workouts
      </Chip>
      <Stack direction="column" gap="3" align="flex-start">
        {choice?.routine ? (
          <>
            <Text fontWeight="semibold">{choice.routine.name}</Text>
            <Button size="sm" onClick={choice.start}>
              {choice.resuming ? 'Resume' : 'Start'}
            </Button>
          </>
        ) : (
          <>
            <Text color="muted">Add your routines to log a workout.</Text>
            <Button asChild variant="outline" size="sm">
              <Link to="/workouts/plan">Your plan</Link>
            </Button>
          </>
        )}
      </Stack>
    </Card>
  );
}
