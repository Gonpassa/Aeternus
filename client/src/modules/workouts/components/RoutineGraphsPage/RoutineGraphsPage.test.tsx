import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { plan } from '../testPlan.ts';

const progressByExercise: Record<number, unknown[]> = {
  1: [
    {
      clientId: 'workout-0001',
      startedAt: '2026-12-01T15:00:00.000Z',
      sets: [{ side: 'both', reps: 5, weight: 165 }],
    },
    {
      clientId: 'workout-0002',
      startedAt: '2026-12-20T15:00:00.000Z',
      sets: [{ side: 'both', reps: 5, weight: 195 }],
    },
  ],
  2: [],
};
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, params }: { children: ReactNode; params?: { exerciseId: string } }) => (
    <a href={params ? `/workouts/exercises/${params.exerciseId}` : '/workouts/plan'}>{children}</a>
  ),
}));
vi.mock('../../api/workoutHooks.ts', () => ({
  useWorkoutPlan: () => ({ data: plan, isPending: false, isError: false }),
}));
vi.mock('../../api/historyHooks.ts', () => ({
  useExerciseProgress: (id: number) => ({
    data: progressByExercise[id] ?? [],
    isPending: false,
    isError: false,
  }),
}));
vi.mock('../../../../styling/useMediaQuery.ts', () => ({ useMediaQuery: () => false }));

const { RoutineGraphsPage } = await import('./RoutineGraphsPage.tsx');

// Intent (AETE-91, the captain): a card per slot in order with Started → Now, Next and a
// graph, opening the exercise; 'No workouts yet' before a first workout.
describe('RoutineGraphsPage', () => {
  it('draws a card per slot with where it started, where it is, and Next', () => {
    render(<RoutineGraphsPage routineId={10} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Back and chest' })).toBeInTheDocument();
    expect(screen.getByText('Each exercise from its first workout to now.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '‹ Your plan' })).toBeInTheDocument();
    const cards = screen.getAllByRole('listitem');
    expect(cards).toHaveLength(2);
    const bench = cards[0] as HTMLElement;
    expect(within(bench).getByRole('link')).toHaveAttribute('href', '/workouts/exercises/1');
    expect(within(bench).getByText('Bench press')).toBeInTheDocument();
    expect(within(bench).getByText('165 → 195 lb')).toBeInTheDocument();
    expect(within(bench).getByText('Next 200 lb')).toBeInTheDocument();
    expect(within(bench).getByRole('img').getAttribute('aria-label')).toBe(
      'Bench press: started 165 lb, now 195 lb; next 200 lb',
    );
  });

  it('says No workouts yet before an exercise has a finished workout', () => {
    render(<RoutineGraphsPage routineId={10} />);
    const pullUp = screen.getAllByRole('listitem')[1] as HTMLElement;
    expect(within(pullUp).getByText('No workouts yet')).toBeInTheDocument();
    expect(within(pullUp).queryByRole('img')).not.toBeInTheDocument();
  });
});
