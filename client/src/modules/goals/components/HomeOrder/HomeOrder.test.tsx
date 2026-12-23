import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { GoalWithMilestones } from '@nee3/shared-types';

const mockMutate = vi.fn();

vi.mock('../../api/goalHooks.ts', () => ({
  useSetGoalHome: () => ({ mutate: mockMutate, isPending: false }),
}));

const { HomeOrder } = await import('./HomeOrder.tsx');

const goal = (id: number, title: string, homePosition: number | null) =>
  ({ id, title, homePosition }) as unknown as GoalWithMilestones;

describe('HomeOrder', () => {
  beforeEach(() => mockMutate.mockReset());

  it('sends the new order when a goal moves up', async () => {
    render(<HomeOrder goals={[goal(1, 'A', 1), goal(2, 'B', 2), goal(3, 'C', null)]} />);

    await userEvent.click(screen.getByRole('button', { name: 'Move B up' }));

    expect(mockMutate).toHaveBeenCalledWith({ goalIds: [2, 1] });
  });

  it('shows nothing with fewer than two goals on home', () => {
    const { container } = render(<HomeOrder goals={[goal(1, 'A', 1)]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
