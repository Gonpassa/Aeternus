import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Exercise } from '@nee3/shared-types';
import { SetSheet } from './SetSheet.tsx';

const bench: Exercise = {
  id: 1,
  name: 'Bench press',
  kind: 'weight and reps',
  sets: 5,
  setsRight: null,
  oneSideAtATime: false,
  range: { min: 5, max: 5 },
  weight: 200,
  weightIsEach: false,
  targetWeight: null,
  note: null,
  goesUpOnItsOwn: true,
  muscles: null,
};

const open = (exercise: Exercise, onSave = vi.fn(), onClear = vi.fn()) =>
  render(
    <SetSheet
      exercise={exercise}
      title="Bench press set 2"
      reps={5}
      weight={exercise.weight}
      logged
      onSave={onSave}
      onClear={onClear}
      onClose={vi.fn()}
    />,
  );

// Intent (AETE-60): a set's reps (1-999, above the top included) and, on a weight and reps lift,
// its own weight; Clear set empties it; reps-only lifts show no weight field.
describe('SetSheet', () => {
  it('saves reps above the top with this set’s weight and shows the range', async () => {
    const onSave = vi.fn();
    open(bench, onSave);
    expect(screen.getByText(/range 5/)).toBeVisible();
    await userEvent.clear(screen.getByLabelText('Reps'));
    await userEvent.type(screen.getByLabelText('Reps'), '8');
    await userEvent.click(screen.getByRole('button', { name: 'More Set weight' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save set' }));
    expect(onSave).toHaveBeenCalledWith(8, 205);
  });

  it('clears the set and shows no weight field for a reps-only lift', async () => {
    const onClear = vi.fn();
    open({ ...bench, kind: 'reps', weight: null }, vi.fn(), onClear);
    expect(screen.queryByLabelText('Set weight')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear set' }));
    expect(onClear).toHaveBeenCalled();
  });
});
