import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { Routine, WorkoutPlan } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { Chip } from '../../../../atoms/Chip/Chip.tsx';
import { Dialog } from '../../../../atoms/Dialog/Dialog.tsx';
import { Heading } from '../../../../atoms/Heading/Heading.tsx';
import { IconButton } from '../../../../atoms/IconButton/IconButton.tsx';
import { Input } from '../../../../atoms/Input/Input.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import {
  useCreateExercise,
  useCreateSlot,
  useDeleteRoutine,
  useDeleteSlot,
  useOrderRoutines,
  useOrderSlots,
  useRenameRoutine,
} from '../../api/workoutHooks.ts';
import { moveId } from '../../utils/planOrder.ts';
import { addedExercise, exercisesNotIn } from '../../utils/planUsage.ts';
import { ExercisePicker } from '../ExercisePicker/ExercisePicker.tsx';
import { RoutineRow } from '../RoutineRow/RoutineRow.tsx';

// A Routine in turn order: its turn pill, name and count, then a card of its rows and a foot
// to add an exercise. The name opens the routine's graphs page. Edit mode turns the name into a field, adds remove and the arrows to
// each row and the routine, and offers Delete routine.
export function RoutineSection({
  plan,
  routine,
  turn,
  editing,
}: {
  plan: WorkoutPlan;
  routine: Routine;
  turn: number;
  editing: boolean;
}) {
  const [name, setName] = useState(routine.name);
  const [adding, setAdding] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const rename = useRenameRoutine();
  const remove = useDeleteRoutine();
  const orderRoutines = useOrderRoutines();
  const createSlot = useCreateSlot();
  const createExercise = useCreateExercise();
  const deleteSlot = useDeleteSlot();
  const orderSlots = useOrderSlots();

  const routineIds = plan.routines.map((other) => other.id);
  const slotIds = routine.slots.map((slot) => slot.id);
  const count = routine.slots.length;
  const countText = `${count} ${count === 1 ? 'exercise' : 'exercises'}`;

  const saveName = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setName(routine.name);
      return;
    }
    if (trimmed === routine.name) return;
    try {
      await rename.mutateAsync({ id: routine.id, name: trimmed });
    } catch {
      // The hook has toasted the server's reason; the typed name stays.
    }
  };
  const moveRoutine = (step: -1 | 1) => {
    const ids = moveId(routineIds, routine.id, step);
    if (ids) orderRoutines.mutate(ids);
  };
  const moveSlot = (slotId: number, step: -1 | 1) => {
    const ids = moveId(slotIds, slotId, step);
    if (ids) orderSlots.mutate({ routineId: routine.id, ids });
  };
  const addExercise = async (exerciseId: number) => {
    await createSlot.mutateAsync({ routineId: routine.id, exerciseId });
    setAdding(false);
  };

  return (
    <Stack as="section" direction="column" gap="2" aria-label={routine.name}>
      <Stack align="center" gap="3">
        <Chip tone="inkBlue" aria-label={`Turn ${turn}`}>
          {turn}
        </Chip>
        {editing ? (
          <Input
            aria-label={`Name of ${routine.name}`}
            flex="1"
            value={name}
            maxLength={120}
            onChange={(event) => setName(event.target.value)}
            onBlur={saveName}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
          />
        ) : (
          <Heading as="h2" variant="card" flex="1" minW="0">
            <Link to="/workouts/routines/$routineId" params={{ routineId: String(routine.id) }}>
              {routine.name} ›
            </Link>
          </Heading>
        )}
        {editing ? (
          <>
            <IconButton
              icon={ArrowUp}
              size="sm"
              variant="outline"
              aria-label={`Move ${routine.name} earlier`}
              disabled={turn === 1}
              onClick={() => moveRoutine(-1)}
            />
            <IconButton
              icon={ArrowDown}
              size="sm"
              variant="outline"
              aria-label={`Move ${routine.name} later`}
              disabled={turn === routineIds.length}
              onClick={() => moveRoutine(1)}
            />
          </>
        ) : (
          <Text variant="muted" textStyle="label">
            {countText}
          </Text>
        )}
      </Stack>
      <Card padding="none">
        <Stack as="ul" direction="column" m="0" p="0" listStyleType="none">
          {routine.slots.map((slot, index) => {
            const exercise = plan.exercises.find((one) => one.id === slot.exerciseId);
            if (!exercise) return null;
            return (
              <Stack
                as="li"
                key={slot.id}
                direction="column"
                borderTopWidth={index ? '1px' : 0}
                borderColor="line"
              >
                <RoutineRow
                  routine={routine}
                  exercise={exercise}
                  editing={editing}
                  isFirst={index === 0}
                  isLast={index === count - 1}
                  onRemove={() => deleteSlot.mutate({ routineId: routine.id, slotId: slot.id })}
                  onMove={(step) => moveSlot(slot.id, step)}
                />
              </Stack>
            );
          })}
        </Stack>
        <Stack
          direction="column"
          gap="2"
          p="3"
          borderTopWidth={count ? '1px' : 0}
          borderColor="line"
        >
          {count === 0 && <Text variant="muted">No exercises in this routine.</Text>}
          {adding ? (
            <ExercisePicker
              candidates={exercisesNotIn(plan, routine)}
              creating={createExercise.isPending || createSlot.isPending}
              onClose={() => setAdding(false)}
              onPick={(exercise) => addExercise(exercise.id).catch(() => undefined)}
              onCreate={async (input) => {
                const response = await createExercise.mutateAsync(input);
                const made = addedExercise(plan, response.plan);
                // The exercise now exists, so a failed slot write must not send the form back to make it
                // again; the picker lists it instead.
                if (made) await addExercise(made.id).catch(() => undefined);
              }}
            />
          ) : (
            <Stack gap="2" wrap="wrap">
              <Button variant="outline" onClick={() => setAdding(true)}>
                Add exercise
              </Button>
              {editing && (
                <Button variant="ghost" onClick={() => setConfirmingDelete(true)}>
                  Delete routine
                </Button>
              )}
            </Stack>
          )}
        </Stack>
      </Card>
      <Dialog
        open={confirmingDelete}
        onClose={() => setConfirmingDelete(false)}
        role="alertdialog"
        header={{ title: `Delete ${routine.name}?` }}
        footer={{
          primary: {
            label: 'Delete routine',
            variant: 'destructive',
            loading: remove.isPending,
            onClick: async () => {
              await remove.mutateAsync(routine.id).catch(() => undefined);
              setConfirmingDelete(false);
            },
          },
          secondary: {
            label: 'Keep',
            variant: 'outline',
            onClick: () => setConfirmingDelete(false),
          },
        }}
      >
        <Text>
          Its {countText} {count === 1 ? 'stays' : 'stay'} in your library.
        </Text>
      </Dialog>
    </Stack>
  );
}
