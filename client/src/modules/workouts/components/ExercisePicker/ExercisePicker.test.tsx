import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { plan } from '../testPlan.ts';
import { ExercisePicker } from './ExercisePicker.tsx';

// A new exercise exists in the library once it is saved, and the library cannot delete it, so
// the form must not stay open to save it a second time.
describe('ExercisePicker', () => {
  it('returns to the list after a new exercise is saved', async () => {
    const onCreate = vi.fn().mockResolvedValue(undefined);
    render(
      <ExercisePicker
        candidates={plan.exercises}
        creating={false}
        onPick={vi.fn()}
        onCreate={onCreate}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'New exercise' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Spanish squat');
    await userEvent.click(screen.getByRole('button', { name: 'Add exercise' }));
    expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ name: 'Spanish squat' }));
    expect(screen.getByRole('button', { name: 'New exercise' })).toBeInTheDocument();
  });

  it('keeps the form when saving the exercise fails', async () => {
    const onCreate = vi.fn().mockRejectedValue(new Error('refused'));
    render(
      <ExercisePicker candidates={[]} creating={false} onPick={vi.fn()} onCreate={onCreate} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'New exercise' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'X');
    await userEvent.click(screen.getByRole('button', { name: 'Add exercise' }));
    expect(screen.getByRole('textbox', { name: 'Name' })).toBeInTheDocument();
  });
});
