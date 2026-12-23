import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { GoalWithMilestones } from '@nee3/shared-types';

const mockUseGoalSummary = vi.fn();

vi.mock('@tanstack/react-router', () => ({
  Link: ({
    to,
    params,
    children,
  }: {
    to: string;
    params?: { goalId: string };
    children: ReactNode;
  }) => <a href={params ? to.replace('$goalId', params.goalId) : to}>{children}</a>,
}));

vi.mock('../../api/goalHooks.ts', () => ({
  useGoalSummary: () => mockUseGoalSummary(),
}));

const { HeadingTowardBand } = await import('./HeadingTowardBand.tsx');

const marathon = {
  id: 7,
  title: 'Run a marathon',
  why: 'To prove I can train for months, not days.',
  year: 2027,
  targetDate: '2027-09-26',
  targetName: 'Race day',
  status: 'active',
  statusNote: null,
  homePosition: 1,
  progress: {
    trackerId: 1,
    fieldId: 1,
    name: 'Longest run',
    fieldKind: 'number',
    unit: 'km',
    kind: 'latest',
    start: 0,
    target: 42,
    current: 16,
  },
  milestones: [
    { id: 1, title: 'Run a 10k', targetDate: null, doneAt: '2027-01-20T00:00:00Z' },
    { id: 2, title: 'Run a half marathon', targetDate: '2027-04-25', doneAt: null },
  ],
} as unknown as GoalWithMilestones;

const summary = (overrides: Record<string, unknown>) => ({
  data: {
    homeGoals: [],
    openCheckInCount: 0,
    openCheckInGoalIds: [],
    hasAnyGoals: true,
    ...overrides,
  },
});

// Frozen on Sunday 2027-03-14, which is 196 days before the Sep 26 race day.
describe('HeadingTowardBand', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 2, 14, 10, 0, 0));
    mockUseGoalSummary.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it('draws each home goal with its countdown, why, progress and next milestone', () => {
    mockUseGoalSummary.mockReturnValue(summary({ homeGoals: [marathon] }));
    render(<HeadingTowardBand />);

    const card = screen.getByRole('link', { name: /Run a marathon/ });
    expect(card).toHaveAttribute('href', '/goals/7');
    expect(card).toHaveTextContent('196 days to race day');
    expect(card).toHaveTextContent('To prove I can train for months, not days.');
    expect(card).toHaveTextContent('16 of 42 km');
    expect(card).toHaveTextContent('Next: Run a half marathon');
  });

  it('links to the Sunday check-in without a number while any goal is open', () => {
    mockUseGoalSummary.mockReturnValue(
      summary({ homeGoals: [marathon], openCheckInCount: 2, openCheckInGoalIds: [7, 8] }),
    );
    render(<HeadingTowardBand />);

    expect(screen.getByRole('link', { name: 'Sunday check-in' })).toHaveAttribute(
      'href',
      '/goals/check-in',
    );
  });

  it('offers no check-in link when nothing is open', () => {
    mockUseGoalSummary.mockReturnValue(summary({ homeGoals: [marathon] }));
    render(<HeadingTowardBand />);

    expect(screen.queryByText(/Sunday check-in/)).not.toBeInTheDocument();
  });

  it('points to Show on home when goals exist but none is on home', () => {
    mockUseGoalSummary.mockReturnValue(summary({}));
    render(<HeadingTowardBand />);

    expect(screen.getByText(/choose Show on home/)).toBeInTheDocument();
  });

  it('invites a first goal when there are none', () => {
    mockUseGoalSummary.mockReturnValue(summary({ hasAnyGoals: false }));
    render(<HeadingTowardBand />);

    expect(screen.getByRole('link', { name: 'Set a goal' })).toHaveAttribute('href', '/goals/new');
  });

  it('shows nothing until the summary has been read', () => {
    mockUseGoalSummary.mockReturnValue({ data: undefined });
    const { container } = render(<HeadingTowardBand />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the year-start window from Dec 26 and not before', () => {
    mockUseGoalSummary.mockReturnValue(summary({ homeGoals: [marathon] }));
    vi.setSystemTime(new Date(2026, 11, 25, 10, 0, 0));
    const before = render(<HeadingTowardBand />);
    expect(screen.queryByText(/A new year starts/)).not.toBeInTheDocument();
    before.unmount();

    vi.setSystemTime(new Date(2026, 11, 26, 10, 0, 0));
    render(<HeadingTowardBand />);
    expect(screen.getByText('A new year starts: set your goals for 2027')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Set a goal for 2027' })).toHaveAttribute(
      'href',
      '/goals/new',
    );
  });
});
