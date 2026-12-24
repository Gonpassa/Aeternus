import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PlanFileLoader } from './PlanFileLoader.tsx';

const { mutate, create } = vi.hoisted(() => ({ mutate: vi.fn(), create: vi.fn() }));
vi.mock('../../api/workoutHooks.ts', () => ({
  useImportPlanFile: () => ({ mutate, isPending: false }),
}));
vi.mock('../../../../atoms/Toaster/Toaster.tsx', () => ({ toaster: { create } }));

const plan = {
  routines: [
    {
      name: 'Workout A',
      slots: [{ exercise: { name: 'Squat', kind: 'weight and reps', sets: 5, reps: '5' } }],
    },
  ],
};

// The captain's ask: a Load a plan file button reads a file shaped like the plan file.
describe('PlanFileLoader', () => {
  it('sends the parsed file as it is', async () => {
    render(<PlanFileLoader />);
    const file = new File([JSON.stringify(plan)], 'plan.json', { type: 'application/json' });
    await userEvent.upload(screen.getByLabelText('Plan file'), file);
    await waitFor(() => expect(mutate).toHaveBeenCalledWith(plan));
  });

  it('says so, and sends nothing, when the file is not JSON', async () => {
    mutate.mockClear();
    render(<PlanFileLoader />);
    const file = new File(['not json'], 'plan.json', { type: 'application/json' });
    await userEvent.upload(screen.getByLabelText('Plan file'), file);
    await waitFor(() => expect(create).toHaveBeenCalled());
    expect(mutate).not.toHaveBeenCalled();
  });

  it('offers the Load a plan file button', () => {
    render(<PlanFileLoader />);
    expect(screen.getByRole('button', { name: 'Load a plan file' })).toBeInTheDocument();
  });
});
