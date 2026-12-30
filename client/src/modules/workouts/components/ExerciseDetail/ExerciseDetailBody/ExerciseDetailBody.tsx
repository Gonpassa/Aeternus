import { useState } from 'react';
import { useNavigate, useRouter } from '@tanstack/react-router';
import type { Exercise, Routine, WorkoutPlan } from '@nee3/shared-types';
import { Button } from '../../../../../atoms/Button/Button.tsx';
import { Heading } from '../../../../../atoms/Heading/Heading.tsx';
import { Stack } from '../../../../../atoms/Stack/Stack.tsx';
import { SideColumnLayout } from '../../../../../atoms/SideColumnLayout/SideColumnLayout.tsx';
import { Text } from '../../../../../atoms/Text/Text.tsx';
import { breakpoints } from '../../../../../styling/breakpoints.ts';
import { useMediaQuery } from '../../../../../styling/useMediaQuery.ts';
import { useCreateExercise, useReplaceSlot, useUpdateExercise } from '../../../api/workoutHooks.ts';
import { addedExercise, exercisesNotIn, routinesUsing } from '../../../utils/planUsage.ts';
import { ExerciseMuscles } from '../../ExerciseMuscles/ExerciseMuscles.tsx';
import { ExerciseForm } from '../../ExerciseForm/ExerciseForm.tsx';
import { ProgressCard } from '../../ProgressCard/ProgressCard.tsx';
import { WeightsByDate } from '../../WeightsByDate/WeightsByDate.tsx';
import { ExercisePicker } from '../../ExercisePicker/ExercisePicker.tsx';

const usageLine = (routines: Routine[]): string => {
  if (routines.length === 0) return 'In no routine. Offered when you swap during a workout.';
  const names = routines.map((routine) => routine.name).join(' and ');
  return routines.length === 1 ? `In ${names}.` : `In ${names}. A change shows in each.`;
};

// One exercise's page once it is loaded: where it is used, its fields, its Muscles card and,
// when opened from a routine row, Replace.
export function ExerciseDetailBody({
  plan,
  exercise,
  routineId,
}: {
  plan: WorkoutPlan;
  exercise: Exercise;
  routineId?: number;
}) {
  const router = useRouter();
  const navigate = useNavigate();
  const [replacing, setReplacing] = useState(false);
  const update = useUpdateExercise();
  const create = useCreateExercise();
  const replace = useReplaceSlot();
  const wide = useMediaQuery(breakpoints.from('lg'));

  const used = routinesUsing(plan, exercise.id);
  // Replace names one place, so it shows only when the route says which routine the row was in.
  const from =
    routineId === undefined ? undefined : used.find((routine) => routine.id === routineId);
  const slot = from?.slots.find((one) => one.exerciseId === exercise.id);

  const back = () => {
    if (router.history.canGoBack()) router.history.back();
    else navigate({ to: '/workouts/plan' });
  };

  const swapIn = async (replacement: Exercise) => {
    if (!from || !slot) return;
    await replace.mutateAsync({
      routineId: from.id,
      slotId: slot.id,
      exerciseId: replacement.id,
    });
    back();
  };

  if (replacing && from && slot) {
    return (
      <SideColumnLayout>
        <Stack direction="column" gap="4">
          <Button variant="link" alignSelf="flex-start" px="0" onClick={() => setReplacing(false)}>
            ‹ {exercise.name}
          </Button>
          <Heading as="h1" variant="page">
            Replace an exercise
          </Heading>
          <Text variant="muted">
            Pick what takes {exercise.name}’s place in {from.name}. {exercise.name} stays in your
            library.
          </Text>
          <ExercisePicker
            candidates={exercisesNotIn(plan, from)}
            creating={create.isPending || replace.isPending}
            newIntro={`This new exercise takes ${exercise.name}’s place in ${from.name}.`}
            newSubmitLabel="Add in its place"
            onPick={(replacement) => swapIn(replacement).catch(() => undefined)}
            onCreate={async (input) => {
              const response = await create.mutateAsync(input);
              const made = addedExercise(plan, response.plan);
              // The exercise now exists, so a failed swap leaves it in the picker rather than the form.
              if (made) await swapIn(made).catch(() => undefined);
            }}
          />
        </Stack>
      </SideColumnLayout>
    );
  }

  const muscles = (
    <ExerciseMuscles exercise={exercise} figureHeight={wide ? 280 : 300} pinFigure={wide} />
  );

  return (
    <SideColumnLayout aside={wide ? muscles : undefined}>
      <Stack direction="column" gap="4">
        <Button variant="link" alignSelf="flex-start" px="0" onClick={back}>
          ‹ Your plan
        </Button>
        <Heading as="h1" variant="page">
          {exercise.name}
        </Heading>
        <Text variant="muted">{usageLine(used)}</Text>
        {from && slot && (
          <Button variant="outline" alignSelf="flex-start" onClick={() => setReplacing(true)}>
            Replace in {from.name}
          </Button>
        )}
        <ProgressCard exercise={exercise} />
        {!wide && muscles}
        <ExerciseForm
          key={exercise.id}
          exercise={exercise}
          pending={update.isPending}
          onSubmit={async (input) => {
            await update.mutateAsync({ id: exercise.id, ...input });
            back();
          }}
          onCancel={back}
        />
        <WeightsByDate exerciseId={exercise.id} weightIsEach={exercise.weightIsEach} />
      </Stack>
    </SideColumnLayout>
  );
}
