import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { WorkoutPlan } from '@nee3/shared-types';
import { exercise, plan } from '../testPlan.ts';

const createExercise = vi.fn();
vi.mock('../../api/workoutHooks.ts', () => ({
  useCreateExercise: () => ({ mutateAsync: createExercise, isPending: false }),
}));

const { AddSheet } = await import('./AddSheet.tsx');

// Intent (AETE-109): adding mid-workout is for today only and offers the library exercises not
// already on today's cards, A to Z, after New exercise.
describe('AddSheet', () => {
  beforeEach(() => createExercise.mockReset());

  it('titles the dialog, says it is for today only and leaves out exercises on today’s cards', () => {
    render(<AddSheet plan={plan} onToday={[1, 2]} onPick={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText('Add an exercise')).toBeVisible();
    expect(screen.getByText('For today only. The plan changes on its own page.')).toBeVisible();
    const names = screen
      .getAllByRole('button')
      .map((button) => button.textContent ?? '')
      .filter((text) => /New exercise|Bench press|Lat pulldown|Pull-up|Squat/.test(text));
    expect(names).toEqual(['New exercise', 'Lat pulldown5×5 · 120 lb', 'Squat5×5 · 200 lb']);
  });

  it('hands back the picked exercise id', async () => {
    const onPick = vi.fn();
    render(<AddSheet plan={plan} onToday={[]} onPick={onPick} onClose={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: /Squat/ }));
    expect(onPick).toHaveBeenCalledWith(4);
  });

  it('adds the exercise just made', async () => {
    const after: WorkoutPlan = { ...plan, exercises: [...plan.exercises, exercise(9, 'Row')] };
    createExercise.mockResolvedValue({ plan: after });
    const onPick = vi.fn();
    render(<AddSheet plan={plan} onToday={[]} onPick={onPick} onClose={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'New exercise' }));
    await userEvent.type(screen.getByRole('textbox', { name: /Name/ }), 'Row');
    await userEvent.click(screen.getByRole('button', { name: /^(Add|Save|Create)/ }));
    expect(onPick).toHaveBeenCalledWith(9);
  });
});
