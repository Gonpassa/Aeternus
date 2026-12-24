import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Exercise, Routine } from '@nee3/shared-types';
import { RoutineCard } from './RoutineCard.tsx';

const { deleteRoutine, deleteSlot } = vi.hoisted(() => ({
  deleteRoutine: vi.fn(),
  deleteSlot: vi.fn(),
}));
vi.mock('../../api/workoutHooks.ts', () => {
  const idle = () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false });
  return {
    useRenameRoutine: idle,
    useDeleteRoutine: () => ({ mutate: deleteRoutine, isPending: false }),
    useOrderRoutines: idle,
    useCreateSlot: idle,
    useDeleteSlot: () => ({ mutate: deleteSlot, isPending: false }),
    useOrderSlots: idle,
  };
});

const routine: Routine = {
  id: 7,
  name: 'Back and chest',
  slots: [
    { id: 1, exerciseId: 1 },
    { id: 2, exerciseId: 1 },
  ],
};

const exercise = (id: number, name: string): Exercise => ({
  id,
  name,
  kind: 'reps',
  sets: 3,
  setsRight: null,
  oneSideAtATime: false,
  range: { min: 8, max: 8 },
  weight: null,
  weightIsEach: false,
  note: null,
  goesUpOnItsOwn: false,
});

// Deleting a routine asks once more, like removing a Goals tracker.
describe('RoutineCard delete', () => {
  it('deletes only on the second tap, naming how many exercises go with it', async () => {
    render(<RoutineCard routine={routine} routineIds={[7]} exercises={[]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Delete Back and chest' }));
    expect(deleteRoutine).not.toHaveBeenCalled();

    await userEvent.click(
      screen.getByRole('button', { name: 'Delete with 2 exercises from Back and chest' }),
    );
    expect(deleteRoutine).toHaveBeenCalledWith(7);
  });
});

// A slot holds one Exercise (CONTEXT.md, Slot): the plan page offers no second exercise to take
// turns with, and removing the exercise removes its slot.
describe('RoutineCard slots', () => {
  const pullDay: Routine = {
    id: 8,
    name: 'Pull',
    slots: [
      { id: 3, exerciseId: 2 },
      { id: 4, exerciseId: 3 },
    ],
  };
  const library = [exercise(2, 'Pull-up'), exercise(3, 'Face pull')];

  it('lists one exercise per slot with no take-turns choice', () => {
    render(<RoutineCard routine={pullDay} routineIds={[8]} exercises={library} />);
    const slots = screen.getAllByRole('listitem');
    expect(slots.map((slot) => slot.textContent)).toEqual(['Pull-up', 'Face pull']);
    expect(screen.getAllByRole('combobox')).toHaveLength(1);
    expect(screen.getByRole('combobox', { name: 'Add an exercise to Pull' })).toBeInTheDocument();
  });

  it('removes the slot when its exercise is removed', async () => {
    render(<RoutineCard routine={pullDay} routineIds={[8]} exercises={library} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remove Face pull from Pull' }));
    expect(deleteSlot).toHaveBeenCalledWith({ routineId: 8, slotId: 4 });
  });
});
