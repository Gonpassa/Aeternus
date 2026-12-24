import { useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Trash2, X } from 'lucide-react';
import type { Exercise, Routine } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Card } from '../../../../atoms/Card/Card.tsx';
import { IconButton } from '../../../../atoms/IconButton/IconButton.tsx';
import { Input } from '../../../../atoms/Input/Input.tsx';
import { Select } from '../../../../atoms/Select/Select.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import {
  useCreateSlot,
  useDeleteRoutine,
  useDeleteSlot,
  useOrderRoutines,
  useOrderSlots,
  useRenameRoutine,
  useUpdateSlot,
} from '../../api/workoutHooks.ts';
import { moveId } from '../../utils/planOrder.ts';

// A Routine as the plan page edits it: its name, its place in the turn order, and its slots.
// A slot with one Exercise is that lift; a slot with several takes turns among them.
export function RoutineCard({
  routine,
  routineIds,
  exercises,
}: {
  routine: Routine;
  routineIds: number[];
  exercises: Exercise[];
}) {
  const [name, setName] = useState(routine.name);
  // Deleting takes its slots with it and a plan file loads only into an empty plan, so a second
  // tap confirms.
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const rename = useRenameRoutine();
  const remove = useDeleteRoutine();
  const orderRoutines = useOrderRoutines();
  const createSlot = useCreateSlot();
  const updateSlot = useUpdateSlot();
  const deleteSlot = useDeleteSlot();
  const orderSlots = useOrderSlots();
  const nameOf = (id: number) => exercises.find((exercise) => exercise.id === id)?.name ?? '?';
  const slotIds = routine.slots.map((slot) => slot.id);
  const items = exercises.map((exercise) => ({ value: String(exercise.id), label: exercise.name }));

  const saveName = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || trimmed === routine.name) return;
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

  return (
    <Card>
      <Stack direction="column" gap="3">
        <Stack as="form" align="end" gap="2" onSubmit={saveName}>
          <Input
            aria-label={`Name of ${routine.name}`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={120}
          />
          <Button type="submit" variant="outline" disabled={rename.isPending}>
            Rename
          </Button>
        </Stack>
        <Stack gap="1" wrap="wrap" align="center">
          <IconButton
            icon={ArrowUp}
            aria-label={`Move ${routine.name} earlier`}
            onClick={() => moveRoutine(-1)}
          />
          <IconButton
            icon={ArrowDown}
            aria-label={`Move ${routine.name} later`}
            onClick={() => moveRoutine(1)}
          />
          {confirmingDelete ? (
            <Button
              variant="destructive"
              loading={remove.isPending}
              aria-label={`Delete with ${routine.slots.length} ${routine.slots.length === 1 ? 'exercise' : 'exercises'} from ${routine.name}`}
              onClick={() => remove.mutate(routine.id)}
            >
              Delete with {routine.slots.length}{' '}
              {routine.slots.length === 1 ? 'exercise' : 'exercises'}
            </Button>
          ) : (
            <IconButton
              icon={Trash2}
              aria-label={`Delete ${routine.name}`}
              onClick={() => setConfirmingDelete(true)}
            />
          )}
        </Stack>

        {routine.slots.length === 0 && <Text variant="muted">No exercises in this routine.</Text>}
        <Stack as="ol" direction="column" gap="2" m="0" p="0">
          {routine.slots.map((slot) => (
            <Stack as="li" key={slot.id} direction="column" gap="2" listStyleType="none">
              <Stack align="center" gap="2" wrap="wrap">
                {slot.exerciseIds.map((id, index) => (
                  <Stack key={id} align="center" gap="1">
                    {index > 0 && (
                      <Text as="span" textStyle="label" color="muted">
                        or
                      </Text>
                    )}
                    <Text as="span">{nameOf(id)}</Text>
                    <IconButton
                      icon={X}
                      size="xs"
                      aria-label={`Remove ${nameOf(id)} from this slot`}
                      onClick={() =>
                        slot.exerciseIds.length === 1
                          ? deleteSlot.mutate({ routineId: routine.id, slotId: slot.id })
                          : updateSlot.mutate({
                              routineId: routine.id,
                              slotId: slot.id,
                              exerciseIds: slot.exerciseIds.filter((other) => other !== id),
                            })
                      }
                    />
                  </Stack>
                ))}
              </Stack>
              <Stack align="center" gap="2" wrap="wrap">
                <Select
                  aria-label={`Take turns with another exercise in slot ${slot.exerciseIds.map(nameOf).join(' or ')}`}
                  placeholder="Take turns with…"
                  items={items.filter((item) => !slot.exerciseIds.includes(Number(item.value)))}
                  value=""
                  onChange={(value) =>
                    updateSlot.mutate({
                      routineId: routine.id,
                      slotId: slot.id,
                      exerciseIds: [...slot.exerciseIds, Number(value)],
                    })
                  }
                />
                <IconButton
                  icon={ArrowUp}
                  size="sm"
                  aria-label={`Move ${slot.exerciseIds.map(nameOf).join(' or ')} up`}
                  onClick={() => moveSlot(slot.id, -1)}
                />
                <IconButton
                  icon={ArrowDown}
                  size="sm"
                  aria-label={`Move ${slot.exerciseIds.map(nameOf).join(' or ')} down`}
                  onClick={() => moveSlot(slot.id, 1)}
                />
              </Stack>
            </Stack>
          ))}
        </Stack>
        <Select
          aria-label={`Add an exercise to ${routine.name}`}
          placeholder="Add an exercise…"
          items={items}
          value=""
          onChange={(value) =>
            createSlot.mutate({ routineId: routine.id, exerciseIds: [Number(value)] })
          }
        />
      </Stack>
    </Card>
  );
}
