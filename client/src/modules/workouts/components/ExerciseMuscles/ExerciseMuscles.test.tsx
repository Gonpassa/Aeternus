import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { plan } from '../testPlan.ts';
import { ExerciseMuscles } from './ExerciseMuscles.tsx';

const calls = vi.hoisted(() => ({ update: vi.fn() }));
vi.mock('../../api/workoutHooks.ts', () => ({
  useUpdateExercise: () => ({ mutateAsync: calls.update, isPending: false }),
}));

const [bench, , lat] = plan.exercises;

beforeEach(() => calls.update.mockReset().mockResolvedValue(undefined));

// Intent: AETE-65 spec 10 - Change muscles, tap a muscle (on the figure or in Every muscle) to
// cycle main, helps, off; Save muscles sends it, Cancel drops it.
describe('ExerciseMuscles', () => {
  it('shows the starter muscles of Bench press with a Change muscles button', () => {
    render(<ExerciseMuscles exercise={bench!} figureHeight={300} />);
    expect(
      within(screen.getByRole('group', { name: 'Works' })).getByRole('button', { name: 'Chest' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Change muscles' })).toBeInTheDocument();
  });

  it('cycles a chip main, helps, off and saves the muscles in figure order', async () => {
    render(<ExerciseMuscles exercise={bench!} figureHeight={300} />);
    await userEvent.click(screen.getByRole('button', { name: 'Change muscles' }));
    expect(
      screen.getByText('Tap a muscle: once for main, again for helps, a third time to clear.'),
    ).toBeInTheDocument();
    const every = within(screen.getByRole('group', { name: 'Every muscle' }));
    // Biceps: main. Triceps (helps now): off. Chest (main now): helps.
    await userEvent.click(every.getByRole('button', { name: 'Biceps' }));
    await userEvent.click(every.getByRole('button', { name: 'Triceps' }));
    await userEvent.click(every.getByRole('button', { name: 'Chest' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save muscles' }));
    expect(calls.update).toHaveBeenCalledWith({
      id: 1,
      muscles: { main: ['biceps'], helps: ['chest', 'front-shoulders'] },
    });
    expect(screen.getByRole('button', { name: 'Change muscles' })).toBeInTheDocument();
  });

  it('cycles a muscle tapped on the figure', async () => {
    const { container } = render(<ExerciseMuscles exercise={lat!} figureHeight={300} />);
    await userEvent.click(screen.getByRole('button', { name: 'Change muscles' }));
    const calf = container.querySelector('[data-muscle="calves"]')!;
    await userEvent.click(calf);
    expect(calf).toHaveAttribute('data-state', 'main');
    await userEvent.click(calf);
    expect(calf).toHaveAttribute('data-state', 'helps');
    await userEvent.click(calf);
    expect(calf).toHaveAttribute('data-state', 'rest');
  });

  it('drops the edits on Cancel and saves nothing', async () => {
    render(<ExerciseMuscles exercise={bench!} figureHeight={300} />);
    await userEvent.click(screen.getByRole('button', { name: 'Change muscles' }));
    await userEvent.click(
      within(screen.getByRole('group', { name: 'Every muscle' })).getByRole('button', {
        name: 'Biceps',
      }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(calls.update).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Biceps' })).not.toBeInTheDocument();
  });

  it('says the muscles of an unknown exercise are not set yet', () => {
    render(<ExerciseMuscles exercise={{ ...bench!, name: 'Zercher carry' }} figureHeight={300} />);
    expect(screen.getByText('Muscles not set yet.')).toBeInTheDocument();
  });
});
