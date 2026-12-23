import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { GoalWithMilestones } from '@nee3/shared-types';
import { GoalCard } from './GoalCard.tsx';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, params }: { children: ReactNode; params: { goalId: string } }) => (
    <a href={`/goals/${params.goalId}`}>{children}</a>
  ),
}));

const goal = {
  id: 4,
  title: 'Read 24 books',
  why: 'Reading is where my best ideas start.',
  year: 2027,
  targetDate: null,
  targetName: null,
  status: 'active',
  statusNote: null,
  progress: {
    trackerId: 1,
    fieldId: 1,
    name: 'Books read',
    fieldKind: 'count',
    unit: null,
    kind: 'total',
    start: 0,
    target: 24,
    current: 3,
  },
  milestones: [],
} as unknown as GoalWithMilestones;

// The whole card is one link, so any part of it opens the goal.
describe('GoalCard', () => {
  it('puts the title, the why and the progress all inside one link to the goal', () => {
    render(<GoalCard goal={goal} today="2026-12-22" />);

    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/goals/4');
    expect(link).toHaveTextContent('Read 24 books');
    expect(link).toHaveTextContent('Reading is where my best ideas start.');
    expect(link).toHaveTextContent('3 of 24');
  });
});
