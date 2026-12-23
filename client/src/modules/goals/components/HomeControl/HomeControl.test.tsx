import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { GoalWithMilestones } from '@nee3/shared-types';

const mockUseGoals = vi.fn();
const mockMutate = vi.fn();

vi.mock('../../api/goalHooks.ts', () => ({
  useGoals: () => mockUseGoals(),
  useSetGoalHome: () => ({ mutate: mockMutate, isPending: false }),
}));

const { HomeControl } = await import('./HomeControl.tsx');
const { HomeOrder } = await import('./HomeOrder.tsx');

const goal = (id: number, title: string, homePosition: number | null) =>
  ({ id, title, homePosition }) as unknown as GoalWithMilestones;

describe('HomeControl', () => {
  beforeEach(() => {
    mockUseGoals.mockReset();
    mockMutate.mockReset();
  });

  it('puts a goal on home after the ones already there', async () => {
    mockUseGoals.mockReturnValue({
      data: [goal(1, 'A', 1), goal(2, 'B', null)],
    });
    render(<HomeControl goalId={2} />);

    await userEvent.click(screen.getByRole('button', { name: 'Show on home' }));

    expect(mockMutate).toHaveBeenCalledWith({ goalIds: [1, 2] });
  });

  it('takes a goal off home and keeps the order of the rest', async () => {
    mockUseGoals.mockReturnValue({
      data: [goal(1, 'A', 1), goal(2, 'B', 2), goal(3, 'C', 3)],
    });
    render(<HomeControl goalId={2} />);

    await userEvent.click(screen.getByRole('button', { name: 'On home' }));

    expect(mockMutate).toHaveBeenCalledWith({ goalIds: [1, 3] });
  });

  it('is off when three goals already fill home, and says why', () => {
    mockUseGoals.mockReturnValue({
      data: [goal(1, 'A', 1), goal(2, 'B', 2), goal(3, 'C', 3), goal(4, 'D', null)],
    });
    render(<HomeControl goalId={4} />);

    expect(screen.getByRole('button', { name: 'Show on home' })).toBeDisabled();
    expect(screen.getByText(/Home holds 3 goals/)).toBeInTheDocument();
  });
});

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
