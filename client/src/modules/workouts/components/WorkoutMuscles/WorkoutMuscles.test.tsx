import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { plan } from '../testPlan.ts';
import { WorkoutMuscles } from './WorkoutMuscles.tsx';

const backAndChest = { ...plan, routines: plan.routines.slice(0, 1) };

// Intent: AETE-66 - the workout page's figure card says Today's routine, titles it with the
// routine's name and shows every muscle the routine's exercises work.
describe('WorkoutMuscles', () => {
  it('names the routine under the eyebrow and lists its muscles', () => {
    render(<WorkoutMuscles plan={backAndChest} figureHeight={280} />);
    expect(screen.getByText('Today’s routine')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Back and chest' })).toBeInTheDocument();
    // Bench press works the chest; Pull-up the lats.
    const main = within(screen.getByRole('group', { name: 'Main work' }));
    expect(main.getByRole('button', { name: 'Lower chest' })).toBeInTheDocument();
    expect(main.getByRole('button', { name: 'Lats' })).toBeInTheDocument();
  });

  it('names the lift a muscle comes from', async () => {
    render(<WorkoutMuscles plan={backAndChest} figureHeight={280} />);
    await userEvent.hover(
      within(screen.getByRole('group', { name: 'Main work' })).getByRole('button', {
        name: 'Lower chest',
      }),
    );
    expect(screen.getByRole('tooltip')).toHaveTextContent('Main in Bench press');
  });
});
