import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { GoalWithMilestones } from '@nee3/shared-types';

const mockUseGoalSummary = vi.fn();
const mockUseGoals = vi.fn();
const mockMutateAsync = vi.fn();
const mockUseCreateCheckIn = vi.fn();

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

vi.mock('../../api/goalHooks.ts', () => ({
  useGoalSummary: () => mockUseGoalSummary(),
  useGoals: () => mockUseGoals(),
  useCreateCheckIn: (goalId: number) => {
    mockUseCreateCheckIn(goalId);
    return { mutateAsync: mockMutateAsync };
  },
}));

const { SundayCheckIn } = await import('./SundayCheckIn.tsx');

const goal = (id: number, title: string) =>
  ({
    id,
    title,
    why: null,
    year: 2027,
    targetDate: null,
    targetName: null,
    status: 'active',
    progress: null,
    milestones: [],
  }) as unknown as GoalWithMilestones;

const withOpen = (ids: number[]) => ({
  data: { homeGoals: [], openCheckInCount: ids.length, openCheckInGoalIds: ids, hasAnyGoals: true },
  isPending: false,
  isError: false,
});

describe('SundayCheckIn', () => {
  beforeEach(() => {
    mockUseGoalSummary.mockReset();
    mockUseGoals.mockReset();
    mockMutateAsync.mockReset();
    mockUseCreateCheckIn.mockReset();
    mockUseGoals.mockReturnValue({
      data: [goal(1, 'Run a marathon'), goal(2, 'Read 24 books'), goal(3, 'Already done')],
      isPending: false,
      isError: false,
    });
  });

  it('walks only the open goals, one at a time, and moves on when one is skipped', async () => {
    mockUseGoalSummary.mockReturnValue(withOpen([1, 2]));
    render(<SundayCheckIn />);

    expect(screen.getByRole('heading', { name: 'Run a marathon' })).toBeInTheDocument();
    expect(screen.getByText('1 of 2')).toBeInTheDocument();
    expect(screen.queryByText('Already done')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Skip this one' }));

    expect(screen.getByRole('heading', { name: 'Read 24 books' })).toBeInTheDocument();
    expect(screen.getByText('2 of 2')).toBeInTheDocument();
  });

  it('appends a check-in for the goal on screen with the line typed', async () => {
    mockUseGoalSummary.mockReturnValue(withOpen([1]));
    mockMutateAsync.mockResolvedValue({});
    render(<SundayCheckIn />);

    await userEvent.type(screen.getByLabelText('What happened'), 'Ran 16 km on Saturday');
    await userEvent.click(screen.getByRole('button', { name: 'Save and next' }));

    await waitFor(() =>
      expect(mockMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({ note: 'Ran 16 km on Saturday' }),
      ),
    );
    expect(mockUseCreateCheckIn).toHaveBeenLastCalledWith(1);
  });

  // Done when: a Sunday check-in saves a reading. It asks for the progress field alone.
  it('asks for the progress field only and sends it as the reading to save', async () => {
    mockUseGoalSummary.mockReturnValue(withOpen([1]));
    mockUseGoals.mockReturnValue({
      data: [
        {
          ...goal(1, 'Restore my hip mobility'),
          progress: {
            trackerId: 7,
            fieldId: 10,
            name: 'Internal rotation',
            fieldKind: 'pair',
            unit: '°',
            kind: 'latest',
            start: 15,
            target: 40,
            current: 15,
          },
        },
      ],
      isPending: false,
      isError: false,
    });
    mockMutateAsync.mockResolvedValue({});
    render(<SundayCheckIn />);

    expect(screen.queryByLabelText('External rotation, now')).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Internal rotation, now, left'), '24');
    await userEvent.type(screen.getByLabelText('Internal rotation, now, right'), '30');
    await userEvent.click(screen.getByRole('button', { name: 'Save and next' }));

    await waitFor(() =>
      expect(mockMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({ reading: { value: 24, right: 30 } }),
      ),
    );
  });

  it('keeps the position and total steady when a goal is saved, as it leaves the open list', async () => {
    mockUseGoalSummary.mockReturnValue(withOpen([1, 2, 4]));
    mockUseGoals.mockReturnValue({
      data: [goal(1, 'Run a marathon'), goal(2, 'Read 24 books'), goal(4, 'Learn Italian')],
      isPending: false,
      isError: false,
    });
    mockMutateAsync.mockResolvedValue({});
    const view = render(<SundayCheckIn />);
    expect(screen.getByText('1 of 3')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('What happened'), 'Ran');
    await userEvent.click(screen.getByRole('button', { name: 'Save and next' }));
    // The server no longer lists the saved goal.
    mockUseGoalSummary.mockReturnValue(withOpen([2, 4]));
    view.rerender(<SundayCheckIn />);

    expect(await screen.findByText('2 of 3')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Read 24 books' })).toBeInTheDocument();
  });

  it('says nothing is waiting when no goal is open', () => {
    mockUseGoalSummary.mockReturnValue(withOpen([]));
    render(<SundayCheckIn />);

    expect(screen.getByText('No goal is waiting for a check-in this week.')).toBeInTheDocument();
  });
});
