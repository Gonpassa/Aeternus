import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { exercise, plan } from '../testPlan.ts';
import { PlanMuscles } from './PlanMuscles.tsx';

// Intent: AETE-65 spec 11 - a card for the whole plan or one routine, scope chips, and label
// lines that name the exercises.
describe('PlanMuscles', () => {
  it('starts on the whole plan with a chip per routine', () => {
    render(<PlanMuscles plan={plan} figureHeight={300} />);
    expect(screen.getByRole('heading', { name: 'Muscles in your plan' })).toBeInTheDocument();
    const scope = within(screen.getByRole('group', { name: 'Muscles scope' }));
    expect(scope.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Whole plan',
      'Back and chest',
      'Legs',
    ]);
    // Pull-up works the lats; only Back and chest has it.
    expect(
      within(screen.getByRole('group', { name: 'Main work' })).getByRole('button', {
        name: 'Lats',
      }),
    ).toBeInTheDocument();
  });

  it('narrows to a routine and names what it does not work', async () => {
    render(<PlanMuscles plan={plan} figureHeight={300} />);
    await userEvent.click(screen.getByRole('button', { name: 'Legs' }));
    expect(screen.getByRole('heading', { name: 'Muscles in Legs' })).toBeInTheDocument();
    const lats = within(screen.getByRole('group', { name: 'Not worked' })).getByRole('button', {
      name: 'Lats',
    });
    await userEvent.hover(lats);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Not worked in Legs');
    await userEvent.unhover(lats);
    const chest = within(screen.getByRole('group', { name: 'Main work' })).getByRole('button', {
      name: 'Lower chest',
    });
    await userEvent.hover(chest);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Main in Bench press');
  });

  it('says what the whole plan does not work', async () => {
    render(<PlanMuscles plan={plan} figureHeight={300} />);
    await userEvent.hover(
      within(screen.getByRole('group', { name: 'Not worked' })).getByRole('button', {
        name: 'Calves',
      }),
    );
    expect(screen.getByRole('tooltip')).toHaveTextContent('Not worked in your plan');
  });

  // Muscle parts request: a whole-Muscle chip names the exercises of every one of its parts.
  it('names every exercise behind a whole-Muscle chip, not only its first part', async () => {
    const chestDay = {
      exercises: [exercise(1, 'Bench press'), exercise(2, 'Incline dumbbell press')],
      routines: [
        {
          id: 10,
          name: 'Chest',
          slots: [
            { id: 1, exerciseId: 1 },
            { id: 2, exerciseId: 2 },
          ],
        },
      ],
    };
    render(<PlanMuscles plan={chestDay} figureHeight={300} />);
    // Upper chest is Incline's main work and the other two are Bench press's, so only the
    // whole chip reads all three.
    await userEvent.hover(
      within(screen.getByRole('group', { name: 'Main work' })).getByRole('button', {
        name: 'Chest',
      }),
    );
    const label = screen.getByRole('tooltip');
    expect(label).toHaveTextContent('Bench press');
    expect(label).toHaveTextContent('Incline dumbbell press');
  });
});
