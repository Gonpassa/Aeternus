import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { GoalWithMilestones } from '@nee3/shared-types';
import { MilestoneList } from './MilestoneList.tsx';

const mutateAsync = vi.fn().mockResolvedValue({});
vi.mock('../../api/goalHooks.ts', () => ({
  useCreateMilestone: () => ({ mutateAsync, isPending: false }),
  useUpdateMilestone: () => ({ mutate: vi.fn(), isPending: false }),
  useDeleteMilestone: () => ({ mutate: vi.fn() }),
}));

const goal = {
  id: 1,
  status: 'active',
  milestones: [],
} as unknown as GoalWithMilestones;

// The approved data model gives a milestone an optional date; this row is the only way to set one.
describe('MilestoneList add row', () => {
  it('sends the optional date with the new milestone, and null when it is left empty', async () => {
    const user = userEvent.setup();
    render(<MilestoneList goal={goal} />);

    await user.type(screen.getByLabelText('New milestone'), 'Book flights');
    await user.type(screen.getByLabelText('Milestone date (optional)'), '2027-05-01');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() =>
      expect(mutateAsync).toHaveBeenCalledWith({ title: 'Book flights', targetDate: '2027-05-01' }),
    );

    await user.type(screen.getByLabelText('New milestone'), 'Pack');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() =>
      expect(mutateAsync).toHaveBeenLastCalledWith({ title: 'Pack', targetDate: null }),
    );
  });
});
