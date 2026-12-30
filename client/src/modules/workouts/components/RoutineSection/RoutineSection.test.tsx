import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { plan } from '../testPlan.ts';
import { RoutineSection } from './RoutineSection.tsx';

const calls = vi.hoisted(() => ({
  deleteSlot: vi.fn(),
  orderSlots: vi.fn(),
  orderRoutines: vi.fn(),
  createSlot: vi.fn(),
  rename: vi.fn(),
  deleteRoutine: vi.fn(),
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({
    children,
    params,
  }: {
    children: ReactNode;
    params: { exerciseId?: string; routineId?: string };
  }) => (
    <a
      href={
        params.routineId
          ? `/workouts/routines/${params.routineId}`
          : `/workouts/exercises/${params.exerciseId}`
      }
    >
      {children}
    </a>
  ),
}));
vi.mock('../../api/workoutHooks.ts', () => {
  const idle = () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false });
  return {
    useRenameRoutine: () => ({ mutateAsync: calls.rename, isPending: false }),
    useDeleteRoutine: () => ({ mutateAsync: calls.deleteRoutine, isPending: false }),
    useOrderRoutines: () => ({ mutate: calls.orderRoutines }),
    useCreateSlot: () => ({ mutateAsync: calls.createSlot, isPending: false }),
    useCreateExercise: idle,
    useDeleteSlot: () => ({ mutate: calls.deleteSlot }),
    useOrderSlots: () => ({ mutate: calls.orderSlots }),
  };
});

const [backAndChest, legs] = plan.routines;

beforeEach(() => {
  Object.values(calls).forEach((call) => call.mockReset().mockResolvedValue(undefined));
});

// The Routines tab's section of one routine, with its turn pill, rows and foot.
describe('RoutineSection rows', () => {
  it('shows the turn, count, plan chip, Goes up chip and note, each row opening its exercise', () => {
    render(<RoutineSection plan={plan} routine={backAndChest!} turn={1} editing={false} />);
    expect(screen.getByLabelText('Turn 1')).toBeInTheDocument();
    expect(screen.getByText('2 exercises')).toBeInTheDocument();
    const bench = screen.getByRole('link', { name: /Bench press/ });
    expect(bench).toHaveAttribute('href', '/workouts/exercises/1');
    expect(within(bench).getByText('5×5 · 200 lb')).toBeInTheDocument();
    expect(within(bench).getByText('Goes up')).toBeInTheDocument();
    expect(within(bench).getByText('Pause on the chest')).toBeInTheDocument();
    const pullUp = screen.getByRole('link', { name: /Pull-up/ });
    expect(within(pullUp).getByText('3×8–10')).toBeInTheDocument();
    expect(within(pullUp).queryByText('Goes up')).not.toBeInTheDocument();
  });

  // Intent (AETE-91, the captain): outside Edit the routine's name links to its graphs page with a ›.
  it('links the routine name to its graphs page outside Edit, and not in Edit', () => {
    const { rerender } = render(
      <RoutineSection plan={plan} routine={backAndChest!} turn={1} editing={false} />,
    );
    const link = screen.getByRole('link', { name: 'Back and chest ›' });
    expect(link).toHaveAttribute('href', '/workouts/routines/10');
    rerender(<RoutineSection plan={plan} routine={backAndChest!} turn={1} editing />);
    expect(screen.queryByRole('link', { name: /Back and chest/ })).not.toBeInTheDocument();
  });

  it('offers New exercise first, then what the routine lacks A to Z, adding at the end', async () => {
    render(<RoutineSection plan={plan} routine={backAndChest!} turn={1} editing={false} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add exercise' }));
    const offered = screen.getAllByRole('button').map((button) => button.textContent);
    expect(offered.slice(0, 3)).toEqual([
      'New exercise',
      expect.stringContaining('Lat pulldown'),
      expect.stringContaining('Squat'),
    ]);
    expect(offered.join()).not.toContain('Bench press');

    await userEvent.click(screen.getByRole('button', { name: /Squat/ }));
    expect(calls.createSlot).toHaveBeenCalledWith({ routineId: 10, exerciseId: 4 });
  });
});

describe('RoutineSection Edit mode', () => {
  it('says a single exercise stays in the library', async () => {
    render(<RoutineSection plan={plan} routine={legs!} turn={2} editing />);
    await userEvent.click(screen.getByRole('button', { name: 'Delete routine' }));
    expect(screen.getByText('Its 1 exercise stays in your library.')).toBeInTheDocument();
  });

  it('puts the remove button first in the row, before the arrows', () => {
    render(<RoutineSection plan={plan} routine={backAndChest!} turn={1} editing />);
    const row = screen.getByRole('button', {
      name: 'Remove Pull-up from Back and chest',
    }).parentElement!;
    const names = within(row)
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label'));
    expect(names).toEqual([
      'Remove Pull-up from Back and chest',
      'Move Pull-up up',
      'Move Pull-up down',
    ]);
  });

  it('removes an exercise from the routine without a confirm', async () => {
    render(<RoutineSection plan={plan} routine={backAndChest!} turn={1} editing />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Remove Pull-up from Back and chest' }),
    );
    expect(calls.deleteSlot).toHaveBeenCalledWith({ routineId: 10, slotId: 101 });
  });

  it('moves a row one place with the arrows and disables them at the ends', async () => {
    render(<RoutineSection plan={plan} routine={backAndChest!} turn={1} editing />);
    expect(screen.getByRole('button', { name: 'Move Bench press up' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Move Pull-up up' }));
    expect(calls.orderSlots).toHaveBeenCalledWith({ routineId: 10, ids: [101, 100] });
  });

  it('moves the routine in the turn order', async () => {
    render(<RoutineSection plan={plan} routine={legs!} turn={2} editing />);
    await userEvent.click(screen.getByRole('button', { name: 'Move Legs earlier' }));
    expect(calls.orderRoutines).toHaveBeenCalledWith([11, 10]);
  });

  it('turns the name into a field saved on leaving it', async () => {
    render(<RoutineSection plan={plan} routine={legs!} turn={2} editing />);
    const field = screen.getByRole('textbox', { name: 'Name of Legs' });
    await userEvent.clear(field);
    await userEvent.type(field, 'Legs and core');
    await userEvent.tab();
    expect(calls.rename).toHaveBeenCalledWith({ id: 11, name: 'Legs and core' });
  });

  it('asks before deleting a routine and says its exercises stay', async () => {
    render(<RoutineSection plan={plan} routine={backAndChest!} turn={1} editing />);
    await userEvent.click(screen.getByRole('button', { name: 'Delete routine' }));
    const dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByText('Delete Back and chest?')).toBeInTheDocument();
    expect(within(dialog).getByText('Its 2 exercises stay in your library.')).toBeInTheDocument();
    expect(calls.deleteRoutine).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete routine' }));
    expect(calls.deleteRoutine).toHaveBeenCalledWith(10);
  });
});
