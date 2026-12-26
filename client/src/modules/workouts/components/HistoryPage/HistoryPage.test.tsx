import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import type { WorkoutHistoryCard } from '@nee3/shared-types';

const mockHistory = vi.fn();

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));
vi.mock('../../api/historyHooks.ts', () => ({ useWorkoutHistory: () => mockHistory() }));

const { HistoryPage } = await import('./HistoryPage.tsx');

const cards: WorkoutHistoryCard[] = [
  {
    clientId: 'workout-0002',
    routineName: 'Back and chest',
    finishedAt: '2026-12-22T15:00:00.000Z',
    lines: [
      {
        exerciseId: 1,
        name: 'Bench press',
        weight: 200,
        sets: [5, 5, 5, 5, 5].map((reps) => ({ side: 'both', reps })),
      },
      {
        exerciseId: 2,
        name: 'Copenhagen plank',
        weight: null,
        sets: [
          { side: 'left', reps: 30 },
          { side: 'right', reps: 31 },
        ],
      },
    ],
  },
  {
    clientId: 'workout-0001',
    routineName: null,
    finishedAt: '2026-12-19T15:00:00.000Z',
    lines: [{ exerciseId: 1, name: 'Bench press', weight: 195, sets: [{ side: 'both', reps: 5 }] }],
  },
];

// Intent (the captain, AETE-33): one card per finished workout, headed by routine name and date,
// each line an exercise with its weight and reps; progress only, no streaks or lateness
// (ADR 0019).
describe('HistoryPage', () => {
  it('writes each exercise line as its weight and the reps of each set, newest card first', () => {
    mockHistory.mockReturnValue({ isPending: false, isError: false, data: cards });
    render(<HistoryPage />);
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual(['Back and chest', 'Workout']);
    const first = screen.getAllByRole('listitem')[0] as HTMLElement;
    expect(within(first).getByText('Bench press, 200 lb')).toBeTruthy();
    expect(within(first).getByText('5 5 5 5 5')).toBeTruthy();
    expect(screen.getByText('Copenhagen plank')).toBeTruthy();
    expect(screen.getByText('L 30 · R 31')).toBeTruthy();
  });

  it('with no finished workout says only that they will show here', () => {
    mockHistory.mockReturnValue({ isPending: false, isError: false, data: [] });
    render(<HistoryPage />);
    expect(screen.getByText('Finished workouts will show here.')).toBeTruthy();
    expect(screen.queryByText(/streak|missed|late|overdue|behind/i)).toBeNull();
  });
});
