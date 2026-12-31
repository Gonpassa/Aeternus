import { useEffect, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import type { Exercise, WorkoutPlan, WorkoutSide } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { LoadingGate } from '../../../../atoms/LoadingGate/LoadingGate.tsx';
import { PageContainer } from '../../../../atoms/PageContainer/PageContainer.tsx';
import { SideColumnLayout } from '../../../../atoms/SideColumnLayout/SideColumnLayout.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import {
  flushWorkoutSets,
  flushWorkoutWeights,
  useDiscardWorkout,
  useFinishWorkout,
  useWorkoutSummary,
} from '../../api/logHooks.ts';
import { breakpoints } from '../../../../styling/breakpoints.ts';
import { useMediaQuery } from '../../../../styling/useMediaQuery.ts';
import { useWorkoutPlan } from '../../api/workoutHooks.ts';
import { useNow } from '../../hooks/useNow.ts';
import { useActiveWorkout, writeActive } from '../../utils/activeWorkoutStore.ts';
import { enqueueSet } from '../../utils/outbox.ts';
import { enqueueWeight, usePendingWeights } from '../../utils/weightOutbox.ts';
import {
  addExercise,
  cancelHold,
  editSet,
  endRest,
  removeCard,
  setKey,
  setTodayWeight,
  swapExercise,
  tapSet,
  todayWeight,
  hasLoggedSet,
  type ActiveWorkout,
} from '../../utils/workoutLogic.ts';
import { ExerciseCard } from '../ExerciseCard/ExerciseCard.tsx';
import { AddSheet } from '../AddSheet/AddSheet.tsx';
import { DiscardDialog } from '../DiscardDialog/DiscardDialog.tsx';
import { FinishSheet } from '../FinishSheet/FinishSheet.tsx';
import { RestBar } from '../RestBar/RestBar.tsx';
import { SetSheet } from '../SetSheet/SetSheet.tsx';
import { SwapSheet } from '../SwapSheet/SwapSheet.tsx';
import { WeightSheet } from '../WeightSheet/WeightSheet.tsx';
import { WorkoutMuscles } from '../WorkoutMuscles/WorkoutMuscles.tsx';

// The workout screen: the routine's name, then its exercise cards in plan order with no
// headings. Every logged set is written to the outbox before anything else, then sent.
export function WorkoutScreen() {
  const active = useActiveWorkout();
  const plan = useWorkoutPlan();
  const navigate = useNavigate();
  const now = useNow(Boolean(active?.hold ?? active?.rest));
  const [swapping, setSwapping] = useState<number | null>(null);
  const [weighing, setWeighing] = useState<number | null>(null);
  const [editingSet, setEditingSet] = useState<{
    exerciseId: number;
    setNumber: number;
    side: WorkoutSide;
  } | null>(null);
  const [adding, setAdding] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const finish = useFinishWorkout();
  const discard = useDiscardWorkout();
  const summary = useWorkoutSummary(active?.clientId ?? '', finishing && Boolean(active));
  const queryClient = useQueryClient();
  const typedWeights = usePendingWeights();
  const wide = useMediaQuery(breakpoints.from('lg'));

  useEffect(() => {
    if (!active) navigate({ to: '/workouts' });
  }, [active, navigate]);

  if (!active) return null;
  // A first weight typed with no signal shows and is logged with at once; it is sent later.
  const library = (plan.data?.exercises ?? []).map((exercise) => {
    const typed = typedWeights[exercise.id];
    return exercise.weight === null && typed ? { ...exercise, weight: typed } : exercise;
  });
  const byId = new Map<number, Exercise>(library.map((exercise) => [exercise.id, exercise]));

  const update = (next: ActiveWorkout) => writeActive(next);

  const send = (result: ReturnType<typeof tapSet>) => {
    if (result.request) {
      enqueueSet(result.request);
      flushWorkoutSets();
    }
    update(result.active);
  };

  const tap = (exercise: Exercise, setNumber: number, side: 'both' | 'left' | 'right') => {
    send(tapSet(active, exercise, setNumber, side, new Date()));
  };

  const holdLabel = (() => {
    if (!active.hold) return '';
    const id = Number(active.hold.key.split('-')[0]);
    return byId.get(id)?.name ?? '';
  })();

  const leave = () => {
    writeActive(null);
    navigate({ to: '/workouts' });
  };

  const swapped =
    swapping === null ? undefined : active.cards.find((card) => card.slotId === swapping);
  const swappedExercise = swapped ? byId.get(swapped.exerciseId) : undefined;
  const weighedExercise = weighing === null ? undefined : byId.get(weighing);
  const editedExercise = editingSet ? byId.get(editingSet.exerciseId) : undefined;
  const editedLogged =
    editingSet && editedExercise
      ? active.sets[setKey(editedExercise.id, editingSet.setNumber, editingSet.side)]
      : undefined;
  const answeredError = isAxiosError(summary.error) && Boolean(summary.error.response);
  const offline = finishing && summary.isError && !answeredError;
  const failed = finishing && summary.isError && answeredError;

  const close = () => update(active.hold ? cancelHold(active) : endRest(active));
  const timing = Boolean(active.hold ?? active.rest);

  const header = (
    <>
      <Stack justify="space-between" align="center">
        <Button asChild variant="ghost" size="sm">
          <Link to="/workouts">‹ Workouts</Link>
        </Button>
        <Button size="sm" onClick={() => setFinishing(true)}>
          Finish
        </Button>
      </Stack>
      <Heading as="h1" variant="page">
        {active.routineName}
      </Heading>
    </>
  );

  const cards = (
    <>
      {active.cards.map((card) => {
        const exercise = byId.get(card.exerciseId);
        if (!exercise) return null;
        return (
          <ExerciseCard
            key={card.slotId}
            exercise={exercise}
            active={active}
            now={now}
            onTap={(setNumber, side) => tap(exercise, setNumber, side)}
            onEditSet={(setNumber, side) =>
              setEditingSet({ exerciseId: exercise.id, setNumber, side })
            }
            onEditWeight={() => setWeighing(exercise.id)}
            onSwap={() => setSwapping(card.slotId)}
            onRemove={
              card.added && !hasLoggedSet(active, exercise.id)
                ? () => update(removeCard(active, card.slotId))
                : undefined
            }
            onSaveWeight={(weight) => {
              enqueueWeight(exercise.id, weight);
              flushWorkoutWeights(queryClient);
            }}
          />
        );
      })}
      {active.cards.length === 0 && <Text variant="muted">This routine has no exercises.</Text>}
      <Button variant="outline" w="100%" onClick={() => setAdding(true)}>
        Add exercise
      </Button>
    </>
  );

  // The figure shows the exercises on today's cards, so a swap changes it and a logged set does not.
  const todaysRoutine: WorkoutPlan = {
    exercises: library,
    routines: [
      {
        id: active.routineId,
        name: active.routineName,
        slots: active.cards.map((card) => ({ id: card.slotId, exerciseId: card.exerciseId })),
      },
    ],
  };

  const aside = (
    <Stack direction="column" gap="4">
      <WorkoutMuscles plan={todaysRoutine} figureHeight={280} />
      {timing && <RestBar active={active} now={now} holdLabel={holdLabel} onClose={close} card />}
    </Stack>
  );

  return (
    <PageContainer maxW={wide ? 'wide' : 'sm'} centered>
      {plan.isPending ? (
        <LoadingGate />
      ) : (
        <>
          {wide ? (
            <>
              <Stack direction="column" gap="4" mb="4">
                {header}
              </Stack>
              <SideColumnLayout aside={aside}>
                <Stack direction="column" gap="4" pb="8">
                  {cards}
                </Stack>
              </SideColumnLayout>
            </>
          ) : (
            <Stack direction="column" gap="4" pb="28">
              {header}
              {cards}
            </Stack>
          )}
          {!wide && <RestBar active={active} now={now} holdLabel={holdLabel} onClose={close} />}
          {swapped && swappedExercise && plan.data && (
            <SwapSheet
              current={swappedExercise}
              plan={plan.data}
              onClose={() => setSwapping(null)}
              onPick={(exerciseId) => {
                update(swapExercise(active, swapped.slotId, exerciseId));
                setSwapping(null);
              }}
            />
          )}
          {adding && plan.data && (
            <AddSheet
              plan={plan.data}
              onToday={active.cards.map((card) => card.exerciseId)}
              onClose={() => setAdding(false)}
              onPick={(exerciseId) => {
                update(addExercise(active, exerciseId));
                setAdding(false);
              }}
            />
          )}
          {weighedExercise && (
            <WeightSheet
              exercise={weighedExercise}
              weight={todayWeight(active, weighedExercise) ?? 0}
              onClose={() => setWeighing(null)}
              onSave={(weight) => {
                update(setTodayWeight(active, weighedExercise.id, weight));
                setWeighing(null);
              }}
            />
          )}
          {editedExercise && editingSet && (
            <SetSheet
              exercise={editedExercise}
              title={`${editedExercise.name} set ${editingSet.setNumber}${
                editingSet.side === 'both' ? '' : ` ${editingSet.side}`
              }`}
              reps={editedLogged?.reps ?? editedExercise.range.max}
              weight={editedLogged?.weight ?? todayWeight(active, editedExercise)}
              logged={Boolean(editedLogged)}
              onClose={() => setEditingSet(null)}
              onClear={() => {
                send(
                  editSet(
                    active,
                    editedExercise,
                    editingSet.setNumber,
                    editingSet.side,
                    null,
                    editedLogged?.weight ?? todayWeight(active, editedExercise),
                    new Date(),
                  ),
                );
                setEditingSet(null);
              }}
              onSave={(reps, weight) => {
                send(
                  editSet(
                    active,
                    editedExercise,
                    editingSet.setNumber,
                    editingSet.side,
                    reps,
                    weight,
                    new Date(),
                  ),
                );
                setEditingSet(null);
              }}
            />
          )}
          {finishing && !discarding && (
            <FinishSheet
              lines={summary.data?.lines}
              loading={summary.isPending || summary.isFetching}
              offline={offline}
              failed={failed}
              saving={finish.isPending}
              onClose={() => setFinishing(false)}
              onSave={(newWeights) =>
                finish.mutate({ clientId: active.clientId, newWeights }, { onSuccess: leave })
              }
              onDiscard={() => setDiscarding(true)}
            />
          )}
          {discarding && (
            <DiscardDialog
              title="Discard this workout?"
              message="Every set you logged in it is deleted."
              confirmLabel="Discard workout"
              loading={discard.isPending}
              failed={discard.isError}
              onClose={() => {
                discard.reset();
                setDiscarding(false);
              }}
              onConfirm={() =>
                discard.mutate(active.clientId, {
                  onSuccess: leave,
                })
              }
            />
          )}
        </>
      )}
    </PageContainer>
  );
}
