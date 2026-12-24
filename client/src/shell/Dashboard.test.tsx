import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';

const mockUseJournalSummary = vi.fn();
const mockUseWorkoutChoice = vi.fn();

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

vi.mock('./AuthProvider.tsx', () => ({
  useAuth: () => ({
    user: { id: 1, username: 'alice', email: 'alice@example.com', createdAt: '', updatedAt: '' },
  }),
}));

vi.mock('../modules/journal/api/journalHooks.ts', () => ({
  useJournalSummary: () => mockUseJournalSummary(),
}));

vi.mock('../modules/dreams/api/dreamHooks.ts', () => ({
  useDreamSummary: () => ({ data: { hasAnyDreams: false, reEncounter: null }, isPending: false }),
}));

vi.mock('../modules/goals/api/goalHooks.ts', () => ({
  useGoalSummary: () => ({ data: undefined }),
}));

vi.mock('../modules/workouts/hooks/useWorkoutChoice.ts', () => ({
  useWorkoutChoice: () => mockUseWorkoutChoice(),
}));

const { Dashboard } = await import('./Dashboard.tsx');

const emptySummary = {
  data: {
    recentEntries: [],
    streak: { current: 0 },
    moodSnapshot: { happy: 0, calm: 0, sad: 0, anxious: 0, angry: 0, steady: 0 },
  },
  isLoading: false,
};

describe('Dashboard', () => {
  beforeEach(() => {
    mockUseJournalSummary.mockReset();
    mockUseJournalSummary.mockReturnValue(emptySummary);
    mockUseWorkoutChoice.mockReset();
    mockUseWorkoutChoice.mockReturnValue({ loading: false, choice: null });
  });

  // Intent (AETE-33, question home): a card names the next routine with Start, or Resume
  // while one is open, and carries no numbers (ADR 0010).
  it('shows the next routine with Start on the workouts card', () => {
    mockUseWorkoutChoice.mockReturnValue({
      loading: false,
      choice: {
        routine: { id: 1, name: 'Back and chest', slots: [] },
        resuming: false,
        start: vi.fn(),
      },
    });
    render(<Dashboard />);

    expect(screen.getByText('Back and chest')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
  });

  it('offers Resume on the workouts card while a workout is open', () => {
    mockUseWorkoutChoice.mockReturnValue({
      loading: false,
      choice: { routine: { id: 1, name: 'Legs', slots: [] }, resuming: true, start: vi.fn() },
    });
    render(<Dashboard />);

    expect(screen.getByRole('button', { name: 'Resume' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start' })).not.toBeInTheDocument();
  });

  it('renders the greeting header with the username', () => {
    render(<Dashboard />);

    expect(screen.getByText('Good to see you, alice.')).toBeInTheDocument();
  });

  it('renders the journal widget from the registry', () => {
    render(<Dashboard />);

    expect(screen.getAllByText('Journal').length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: 'New entry' })).toHaveAttribute('href', '/journal/new');
  });

  it('shows the empty-state CTA for a zero-entry user', () => {
    render(<Dashboard />);

    expect(screen.getByRole('link', { name: 'Start your first entry' })).toBeInTheDocument();
  });

  it('does not show the empty-state CTA once entries exist', () => {
    mockUseJournalSummary.mockReturnValue({
      data: {
        recentEntries: [{ id: 1, date: '2026-08-01', title: 'A good day', primaryMood: 'happy' }],
        streak: { current: 1 },
        moodSnapshot: { happy: 1, calm: 0, sad: 0, anxious: 0, angry: 0, steady: 0 },
      },
      isLoading: false,
    });

    render(<Dashboard />);

    expect(screen.queryByRole('link', { name: 'Start your first entry' })).not.toBeInTheDocument();
  });
});
