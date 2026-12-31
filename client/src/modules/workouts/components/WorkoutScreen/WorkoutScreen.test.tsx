import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { plan } from '../testPlan.ts';
import { ACTIVE_KEY, writeActive } from '../../utils/activeWorkoutStore.ts';
import { startWorkout } from '../../utils/workoutLogic.ts';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>,
  useNavigate: () => vi.fn(),
}));
vi.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({}) }));
vi.mock('../../api/workoutHooks.ts', () => ({
  useWorkoutPlan: () => ({ data: plan, isPending: false }),
  useCreateExercise: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock('../../api/logHooks.ts', () => ({
  flushWorkoutSets: vi.fn(),
  flushWorkoutWeights: vi.fn(),
  useDiscardWorkout: () => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false, isError: false }),
  useFinishWorkout: () => ({ mutate: vi.fn(), isPending: false }),
  useWorkoutSummary: () => ({
    data: undefined,
    isPending: false,
    isFetching: false,
    isError: false,
  }),
}));
vi.mock('../WorkoutMuscles/WorkoutMuscles.tsx', () => ({ WorkoutMuscles: () => null }));

const { WorkoutScreen } = await import('./WorkoutScreen.tsx');

const start = (slotExerciseIds: number[]) =>
  writeActive(
    startWorkout(
      {
        id: 10,
        name: 'Back and chest',
        slots: slotExerciseIds.map((exerciseId, i) => ({ id: 100 + i, exerciseId })),
      },
      'workout-client-id-0001',
      new Date('2026-12-20T10:00:00Z'),
    ),
  );

// Intent (AETE-109): an Add exercise button ends the workout screen, also with no exercises, and
// an added card can be removed until it has a set.
describe('WorkoutScreen add exercise', () => {
  beforeEach(() => {
    localStorage.clear();
    writeActive(null);
  });

  it('shows Add exercise even when the routine has no exercises', () => {
    start([]);
    render(<WorkoutScreen />);
    expect(screen.getByRole('button', { name: 'Add exercise' })).toBeVisible();
  });

  it('adds a card at the bottom without the exercises already on a card', async () => {
    start([1]);
    render(<WorkoutScreen />);
    await userEvent.click(screen.getByRole('button', { name: 'Add exercise' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).queryByRole('button', { name: /Bench press/ })).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: /Squat/ }));
    const sections = screen.getAllByRole('region').map((el) => el.getAttribute('aria-label'));
    expect(sections).toEqual(['Bench press', 'Squat']);
    expect(JSON.parse(localStorage.getItem(ACTIVE_KEY) ?? '{}').cards[1]).toMatchObject({
      exerciseId: 4,
      added: true,
    });
  });

  it('removes an added card with Remove from today until a set is logged', async () => {
    start([1]);
    render(<WorkoutScreen />);
    await userEvent.click(screen.getByRole('button', { name: 'Add exercise' }));
    await userEvent.click(screen.getByRole('button', { name: /Squat/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Squat set 1: empty' }));
    expect(screen.queryByRole('button', { name: 'Remove from today' })).not.toBeInTheDocument();
  });

  it('takes an added card away with Remove from today', async () => {
    start([1]);
    render(<WorkoutScreen />);
    await userEvent.click(screen.getByRole('button', { name: 'Add exercise' }));
    await userEvent.click(screen.getByRole('button', { name: /Squat/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove from today' }));
    expect(screen.queryByRole('region', { name: 'Squat' })).not.toBeInTheDocument();
  });
});
