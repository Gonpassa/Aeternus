import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { exercise } from '../testPlan.ts';
import { ExerciseForm } from './ExerciseForm.tsx';

// The fields the plan card lists, for a weight and reps exercise and for the other kinds.
describe('ExerciseForm', () => {
  it('saves the stepped sets, the typed weight and the goes-up choice', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <ExerciseForm exercise={exercise(1, 'Bench press')} pending={false} onSubmit={onSubmit} />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'More Sets' }));
    const weight = screen.getByRole('textbox', { name: 'Weight' });
    await userEvent.clear(weight);
    await userEvent.type(weight, '202.5{Enter}');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Goes up 5 lb on its own' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save exercise' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        sets: 6,
        weight: 202.5,
        goesUpOnItsOwn: true,
        kind: 'weight and reps',
      }),
    );
  });

  // AETE-91 (the captain chose ahead=target): a target weight field, saved with the exercise.
  it('saves the typed target weight, and none for a hold', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <ExerciseForm exercise={exercise(1, 'Bench press')} pending={false} onSubmit={onSubmit} />,
    );
    await userEvent.type(screen.getByRole('textbox', { name: 'Target weight' }), '225{Enter}');
    await userEvent.click(screen.getByRole('button', { name: 'Save exercise' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ targetWeight: 225 }));

    await userEvent.click(screen.getByRole('radio', { name: 'Hold' }));
    expect(screen.queryByRole('textbox', { name: 'Target weight' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save exercise' }));
    expect(onSubmit).toHaveBeenLastCalledWith(expect.objectContaining({ targetWeight: null }));
  });

  it('asks for a weight the first time when it is left empty', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <ExerciseForm exercise={exercise(1, 'Bench press')} pending={false} onSubmit={onSubmit} />,
    );
    const weight = screen.getByRole('textbox', { name: 'Weight' });
    await userEvent.clear(weight);
    await userEvent.tab();
    await userEvent.click(screen.getByRole('button', { name: 'Save exercise' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ weight: null }));
  });

  it('hides the weight for a hold, reads seconds and saves no weight', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ExerciseForm exercise={exercise(1, 'Plank')} pending={false} onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole('radio', { name: 'Hold' }));
    expect(screen.queryByRole('textbox', { name: 'Weight' })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Seconds from' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save exercise' }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'hold', weight: null, goesUpOnItsOwn: false }),
    );
  });

  it('asks for left and right sets when one side at a time', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <ExerciseForm exercise={exercise(1, 'Calf raise')} pending={false} onSubmit={onSubmit} />,
    );
    await userEvent.click(screen.getByRole('checkbox', { name: 'One side at a time' }));
    await userEvent.click(screen.getByRole('button', { name: 'More Right sets' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save exercise' }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ oneSideAtATime: true, sets: 5, setsRight: 6 }),
    );
  });

  it('keeps the range ends in order', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ExerciseForm exercise={exercise(1, 'Curl')} pending={false} onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole('button', { name: 'More Reps from' }));
    await userEvent.click(screen.getByRole('button', { name: 'More Reps from' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save exercise' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ range: { min: 7, max: 7 } }));
  });
});
