import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { plan } from '../../testPlan.ts';
import { ExerciseDetailBody } from './ExerciseDetailBody.tsx';

const calls = vi.hoisted(() => ({
  replace: vi.fn(),
  update: vi.fn(),
  navigate: vi.fn(),
  back: vi.fn(),
}));
vi.mock('@tanstack/react-router', () => ({
  useRouter: () => ({ history: { back: calls.back, canGoBack: () => true } }),
  useNavigate: () => calls.navigate,
}));
vi.mock('../../../api/workoutHooks.ts', () => ({
  useCreateExercise: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateExercise: () => ({ mutateAsync: calls.update, isPending: false }),
  useReplaceSlot: () => ({ mutateAsync: calls.replace, isPending: false }),
}));
vi.mock('../../WeightsByDate/WeightsByDate.tsx', () => ({ WeightsByDate: () => null }));
vi.mock('../../ProgressCard/ProgressCard.tsx', () => ({ ProgressCard: () => null }));

const [bench, pullUp, lat, squat] = plan.exercises;

beforeEach(() => {
  Object.values(calls).forEach((call) => call.mockReset().mockResolvedValue(undefined));
});

// The exercise's page: where it is used, and Replace only when a routine row opened it.
describe('ExerciseDetailBody', () => {
  it('names the one routine using it and offers Replace in it', () => {
    render(<ExerciseDetailBody plan={plan} exercise={pullUp!} routineId={10} />);
    expect(screen.getByText('In Back and chest.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Replace in Back and chest' })).toBeInTheDocument();
  });

  it('says a change shows in each of two routines, and offers no Replace from the library', () => {
    render(<ExerciseDetailBody plan={plan} exercise={bench!} />);
    expect(
      screen.getByText('In Back and chest and Legs. A change shows in each.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Replace in/ })).not.toBeInTheDocument();
  });

  it('says an exercise in no routine is offered when you swap', () => {
    render(<ExerciseDetailBody plan={plan} exercise={squat!} />);
    expect(
      screen.getByText('In no routine. Offered when you swap during a workout.'),
    ).toBeInTheDocument();
  });

  it('replaces in the same place with a library exercise the routine lacks', async () => {
    render(<ExerciseDetailBody plan={plan} exercise={pullUp!} routineId={10} />);
    await userEvent.click(screen.getByRole('button', { name: 'Replace in Back and chest' }));
    expect(screen.getByRole('heading', { name: 'Replace an exercise' })).toBeInTheDocument();
    // Bench press is already in Back and chest, so it is not offered.
    expect(screen.queryByRole('button', { name: /Bench press/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Lat pulldown/ }));
    expect(calls.replace).toHaveBeenCalledWith({
      routineId: 10,
      slotId: 101,
      exerciseId: lat!.id,
    });
    // The pick returns to the plan, where the new exercise now stands in the row.
    expect(calls.back).toHaveBeenCalled();
    expect(calls.navigate).not.toHaveBeenCalled();
  });

  it('goes back from Replace to the exercise', async () => {
    render(<ExerciseDetailBody plan={plan} exercise={pullUp!} routineId={10} />);
    await userEvent.click(screen.getByRole('button', { name: 'Replace in Back and chest' }));
    await userEvent.click(screen.getByRole('button', { name: '‹ Pull-up' }));
    expect(screen.getByRole('heading', { name: 'Pull-up' })).toBeInTheDocument();
  });
});
