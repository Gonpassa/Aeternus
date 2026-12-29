import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import type { WorkoutHistoryCard } from '@nee3/shared-types';

import { breakpoints } from '../../../../styling/breakpoints.ts';

const mockHistory = vi.fn();

const setWindowWidth = (desktop: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: desktop && query === breakpoints.from('lg'),
    addEventListener: () => {},
    removeEventListener: () => {},
  }));

afterEach(() => vi.unstubAllGlobals());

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
        sets: [5, 5, 5, 5, 5].map((reps) => ({ side: 'both', reps, weight: 200 })),
      },
      {
        exerciseId: 2,
        name: 'Copenhagen plank',
        weight: null,
        weightIsEach: false,
        kind: 'hold',
        sets: [
          { side: 'left', reps: 30, weight: null },
          { side: 'right', reps: 31, weight: null },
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
        sets: [{ side: 'both', reps: 5, weight: 195 }],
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
    const sets = [{ side: 'both' as const, reps: 8, weight: 70 }];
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
              weightIsEach: true,
              kind: 'weight and reps',
              sets,
            },
            {
              exerciseId: 4,
              name: 'Pull-up',
              weightIsEach: false,
              kind: 'reps',
              sets: [{ side: 'both' as const, reps: 8, weight: null }],
            },
          ],
        },
      ],
    });
    render(<HistoryPage />);
    expect(screen.getByText('Incline dumbbell press, 70 lb each')).toBeTruthy();
    expect(screen.getByText('Pull-up, bodyweight')).toBeTruthy();
  });

  // Intent (AETE-60): a lift done at two weights lists each weight before its sets.
  it('groups a line’s sets by weight when the weight changed during the workout', () => {
    const mixed = [200, 200, 200, 185, 185].map((weight, i) => ({
      side: 'both' as const,
      reps: i === 2 ? 3 : 5,
      weight,
    }));
    mockHistory.mockReturnValue({
      isPending: false,
      isError: false,
      data: [
        {
          clientId: 'workout-0004',
          routineName: 'Back and chest',
          startedAt: '2026-12-22T15:00:00.000Z',
          lines: [
            {
              exerciseId: 1,
              name: 'Bench press',
              weightIsEach: false,
              kind: 'weight and reps',
              sets: mixed,
            },
          ],
        },
      ],
    });
    render(<HistoryPage />);
    expect(screen.getByText('Bench press')).toBeTruthy();
    expect(screen.getByText('200 lb 5 5 3, 185 lb 5 5')).toBeTruthy();
  });

  // Intent (bug fix): a line with no weight never reads "undefined". A server from before per-set
  // weights, as after a rollback, answers with a weight on the line and none on its sets.
  it('never writes undefined for a line whose sets carry no weight', () => {
    mockHistory.mockReturnValue({
      isPending: false,
      isError: false,
      data: [
        {
          clientId: 'workout-0005',
          routineName: 'Back and chest',
          startedAt: '2026-12-28T15:00:00.000Z',
          lines: [
            {
              exerciseId: 1,
              name: 'Bench press',
              weight: 135,
              weightIsEach: false,
              kind: 'weight and reps',
              sets: [5, 5, 5, 5, 5].map((reps) => ({ side: 'both', reps })),
            },
            {
              exerciseId: 4,
              name: 'Pull-up',
              weight: null,
              weightIsEach: false,
              kind: 'reps',
              sets: [8, 6, 5].map((reps) => ({ side: 'both', reps })),
            },
          ],
        },
      ],
    });
    render(<HistoryPage />);
    expect(screen.queryByText(/undefined/)).toBeNull();
    expect(screen.getByText('Bench press')).toBeTruthy();
    expect(screen.getByText('Pull-up, bodyweight')).toBeTruthy();
  });

  it('with no finished workout says only that they will show here', () => {
    mockHistory.mockReturnValue({ isPending: false, isError: false, data: [] });
    render(<HistoryPage />);
    expect(screen.getByText('Finished workouts will show here.')).toBeTruthy();
    expect(screen.queryByText(/streak|missed|late|overdue|behind/i)).toBeNull();
  });

  // Intent (AETE-66 history-desktop): from 1024 px each exercise is a row of name, weight and
  // reps; a lift done at two weights takes a row per weight; a hold has no weight and its seconds
  // end in ' s'.
  describe('from 1024 px', () => {
    const rowCells = (row: HTMLElement) =>
      Array.from(row.querySelectorAll('span')).map((cell) => cell.textContent);

    it('lays each exercise out as name, weight and reps cells', () => {
      setWindowWidth(true);
      mockHistory.mockReturnValue({ isPending: false, isError: false, data: cards });
      render(<HistoryPage />);
      const rows = screen.getAllByRole('listitem') as HTMLElement[];
      expect(rows.map(rowCells)).toEqual([
        ['Bench press', '200 lb', '5 5 5 5 5'],
        ['Copenhagen plank', '', 'L 30 s · R 31 s'],
        ['Bench press', '195 lb', '5'],
      ]);
    });

    it('keeps a lift done at two weights as one item with a row per weight, the name on the first', () => {
      setWindowWidth(true);
      const mixed = [200, 200, 200, 185, 185].map((weight, i) => ({
        side: 'both' as const,
        reps: i === 2 ? 3 : 5,
        weight,
      }));
      mockHistory.mockReturnValue({
        isPending: false,
        isError: false,
        data: [
          {
            clientId: 'workout-0004',
            routineName: 'Back and chest',
            startedAt: '2026-12-22T15:00:00.000Z',
            lines: [
              {
                exerciseId: 1,
                name: 'Bench press',
                weightIsEach: false,
                kind: 'weight and reps',
                sets: mixed,
              },
              {
                exerciseId: 3,
                name: 'Incline dumbbell press',
                weightIsEach: true,
                kind: 'weight and reps',
                sets: [{ side: 'both' as const, reps: 8, weight: 70 }],
              },
              {
                exerciseId: 4,
                name: 'Pull-up',
                weightIsEach: false,
                kind: 'reps',
                sets: [{ side: 'both' as const, reps: 8, weight: null }],
              },
            ],
          },
        ],
      });
      render(<HistoryPage />);
      const rows = screen.getAllByRole('listitem') as HTMLElement[];
      expect(rows.map(rowCells)).toEqual([
        ['Bench press', '200 lb', '5 5 3', '', '185 lb', '5 5'],
        ['Incline dumbbell press', '70 lb each', '8'],
        ['Pull-up', 'bodyweight', '8'],
      ]);
      expect(screen.queryByText(/streak|missed|late|overdue|behind|total/i)).toBeNull();
    });
  });
});
