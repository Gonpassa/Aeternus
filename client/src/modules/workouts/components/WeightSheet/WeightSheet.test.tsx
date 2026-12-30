import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Exercise } from '@nee3/shared-types';
import { WeightSheet } from './WeightSheet.tsx';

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

// Intent (AETE-60): a 5 lb stepper that takes typing, with the plan's weight beside it; an
// emptied field returns to the last weight, so Save weight always saves a number.
describe('WeightSheet', () => {
  it('steps 5 lb, shows the plan weight and saves the weight', async () => {
    const onSave = vi.fn();
    render(<WeightSheet exercise={bench} weight={185} onSave={onSave} onClose={vi.fn()} />);
    expect(screen.getByText('Your plan: 200 lb.')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'More Weight' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save weight' }));
    expect(onSave).toHaveBeenCalledWith(190);
  });

  it('returns an emptied weight field to the last weight and saves that', async () => {
    const onSave = vi.fn();
    render(<WeightSheet exercise={bench} weight={185} onSave={onSave} onClose={vi.fn()} />);
    await userEvent.clear(screen.getByLabelText('Weight'));
    await userEvent.click(screen.getByRole('button', { name: 'Save weight' }));
    expect(onSave).toHaveBeenCalledWith(185);
  });
});
