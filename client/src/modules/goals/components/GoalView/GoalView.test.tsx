import type { ReactNode } from 'react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AxiosError } from 'axios';
import type { GoalDetail } from '@nee3/shared-types';
import { GoalView } from './GoalView.tsx';

const state = vi.hoisted(() => ({ goal: {} as Record<string, unknown> }));
vi.mock('../../api/goalHooks.ts', () => ({
  useGoal: () => state.goal,
  useGoals: () => ({ data: [] }),
  useSetGoalHome: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateGoal: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useCloseGoal: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useCreateCheckIn: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useCreateMilestone: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateMilestone: () => ({ mutate: vi.fn(), isPending: false }),
  useDeleteMilestone: () => ({ mutate: vi.fn() }),
  useCreateLink: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUploadFile: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteAttachment: () => ({ mutate: vi.fn() }),
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/goals">{children}</a>,
  useNavigate: () => vi.fn(),
}));

const ended = (statusAt: string): GoalDetail =>
  ({
    id: 1,
    title: 'Learn to sail',
    why: null,
    year: 2027,
    targetDate: null,
    targetName: null,
    quote: null,
    status: 'achieved',
    statusNote: 'Crossed the bay alone',
    statusAt,
    progress: null,
    attachments: [],
    trackers: [],
    milestones: [],
    checkIns: [],
  }) as unknown as GoalDetail;

describe('GoalView', () => {
  beforeAll(() => {
    vi.stubEnv('TZ', 'America/Mendoza');
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  // Closed at 10:30 PM on the user's own March 14: the UTC day is already the 15th west of
  // Greenwich, but the page must keep saying the 14th.
  it("dates an ended goal by the user's own day", () => {
    state.goal = {
      isPending: false,
      isError: false,
      data: ended(new Date(2027, 2, 14, 22, 30).toISOString()),
    };
    render(<GoalView goalId={1} />);

    expect(screen.getByText('Achieved on Mar 14, 2027')).toBeInTheDocument();
  });

  it('shows the motivation quote when there is one', () => {
    state.goal = {
      isPending: false,
      isError: false,
      data: { ...ended('2027-03-14T12:00:00.000Z'), status: 'active', quote: 'Keep showing up.' },
    };
    render(<GoalView goalId={1} />);

    expect(screen.getByText('Keep showing up.')).toBeInTheDocument();
  });

  it('offers Show on home on an active goal and not on an ended one', () => {
    state.goal = {
      isPending: false,
      isError: false,
      data: { ...ended('2027-03-14T12:00:00.000Z'), status: 'active' },
    };
    const active = render(<GoalView goalId={1} />);
    expect(screen.getByRole('button', { name: 'Show on home' })).toBeInTheDocument();
    active.unmount();

    state.goal = { isPending: false, isError: false, data: ended('2027-03-14T12:00:00.000Z') };
    render(<GoalView goalId={1} />);
    expect(screen.queryByRole('button', { name: 'Show on home' })).not.toBeInTheDocument();
  });

  it('says a goal could not be loaded when the request failed, not that it is gone', () => {
    state.goal = { isPending: false, isError: true, data: undefined, error: new Error('offline') };
    render(<GoalView goalId={1} />);

    expect(screen.getByText('That goal could not be loaded.')).toBeInTheDocument();
  });

  it('says a goal is not here when the server answered 404', () => {
    const error = new AxiosError('missing', '404', undefined, undefined, {
      status: 404,
    } as never);
    state.goal = { isPending: false, isError: true, data: undefined, error };
    render(<GoalView goalId={1} />);

    expect(screen.getByText('That goal is not here.')).toBeInTheDocument();
  });
});
