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
    startedAt: '2026-12-22T15:00:00.000Z',
    lines: [
      {
        exerciseId: 1,
        name: 'Bench press',
        weight: 200,
        weightIsEach: false,
        kind: 'weight and reps',
        sets: [5, 5, 5, 5, 5].map((reps) => ({ side: 'both', reps })),
      },
      {
        exerciseId: 2,
        name: 'Copenhagen plank',
        weight: null,
        weightIsEach: false,
        kind: 'hold',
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
    startedAt: '2026-12-19T15:00:00.000Z',
    lines: [
      {
        exerciseId: 1,
        name: 'Bench press',
        weight: 195,
        weightIsEach: false,
        kind: 'weight and reps',
        sets: [{ side: 'both', reps: 5 }],
      },
    ],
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

  it('writes dumbbells as each and a reps-only line as bodyweight', () => {
    const sets = [{ side: 'both' as const, reps: 8 }];
    mockHistory.mockReturnValue({
      isPending: false,
      isError: false,
      data: [
        {
          clientId: 'workout-0003',
          routineName: 'Back and chest',
          startedAt: '2026-12-21T15:00:00.000Z',
          lines: [
            {
              exerciseId: 3,
              name: 'Incline dumbbell press',
              weight: 70,
              weightIsEach: true,
              kind: 'weight and reps',
              sets,
            },
            {
              exerciseId: 4,
              name: 'Pull-up',
              weight: null,
              weightIsEach: false,
              kind: 'reps',
              sets,
            },
          ],
        },
      ],
    });
    render(<HistoryPage />);
    expect(screen.getByText('Incline dumbbell press, 70 lb each')).toBeTruthy();
    expect(screen.getByText('Pull-up, bodyweight')).toBeTruthy();
  });

  it('with no finished workout says only that they will show here', () => {
    mockHistory.mockReturnValue({ isPending: false, isError: false, data: [] });
    render(<HistoryPage />);
    expect(screen.getByText('Finished workouts will show here.')).toBeTruthy();
    expect(screen.queryByText(/streak|missed|late|overdue|behind/i)).toBeNull();
  });
});
