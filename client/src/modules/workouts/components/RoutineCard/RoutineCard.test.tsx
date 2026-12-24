import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Routine } from '@nee3/shared-types';
import { RoutineCard } from './RoutineCard.tsx';

const { deleteRoutine } = vi.hoisted(() => ({ deleteRoutine: vi.fn() }));
vi.mock('../../api/workoutHooks.ts', () => {
  const idle = () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false });
  return {
    useRenameRoutine: idle,
    useDeleteRoutine: () => ({ mutate: deleteRoutine, isPending: false }),
    useOrderRoutines: idle,
    useCreateSlot: idle,
    useUpdateSlot: idle,
    useDeleteSlot: idle,
    useOrderSlots: idle,
  };
});

const routine: Routine = {
  id: 7,
  name: 'Back and chest',
  slots: [
    { id: 1, exerciseIds: [1] },
    { id: 2, exerciseIds: [1] },
  ],
};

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
