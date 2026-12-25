import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { WorkoutPlan } from '@nee3/shared-types';
import { exercise, plan } from '../testPlan.ts';

const createExercise = vi.fn();
vi.mock('../../api/workoutHooks.ts', () => ({
  useCreateExercise: () => ({ mutateAsync: createExercise, isPending: false }),
}));

const { SwapSheet } = await import('./SwapSheet.tsx');

const squat = plan.exercises.find((entry) => entry.name === 'Squat')!;

// Intent: a swap is for today only and picks from the whole library, the same A-to-Z list the
// plan page's Replace offers; an exercise made here is the one swapped in.
describe('SwapSheet', () => {
  beforeEach(() => createExercise.mockReset());

  it('lists the other library exercises A to Z with their plan chips', () => {
    render(<SwapSheet current={squat} plan={plan} onPick={vi.fn()} onClose={vi.fn()} />);
    const names = screen
      .getAllByRole('button')
      .map((button) => button.textContent ?? '')
      .filter((text) => /Bench press|Lat pulldown|Pull-up|Squat/.test(text));
    expect(names).toEqual(['Bench press5×5 · 200 lb', 'Lat pulldown5×5 · 120 lb', 'Pull-up3×8–10']);
    expect(screen.getByText('For today only. The plan changes on its own page.')).toBeVisible();
  });

  it('swaps in the exercise just made even when another has the same name', async () => {
    const after: WorkoutPlan = {
      ...plan,
      exercises: [...plan.exercises, exercise(9, 'Squat')],
    };
    createExercise.mockResolvedValue({ plan: after });
    const onPick = vi.fn();
    render(
      <SwapSheet current={plan.exercises[0]!} plan={plan} onPick={onPick} onClose={vi.fn()} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'New exercise' }));
    await userEvent.type(screen.getByRole('textbox', { name: /Name/ }), 'Squat');
    await userEvent.click(screen.getByRole('button', { name: /^(Add|Save|Create)/ }));
    expect(onPick).toHaveBeenCalledWith(9);
  });
});
