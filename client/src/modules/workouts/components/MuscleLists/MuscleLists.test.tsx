import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { exerciseRows, planRows, planMuscles } from '../../utils/muscles.ts';
import { plan } from '../testPlan.ts';
import { MuscleLists } from './MuscleLists.tsx';

// Intent: AETE-65 spec 5 - chips in labelled rows, exercise Works and Helps, plan Main work,
// Only helps and Not worked; chips are buttons and the keyboard route to the figure's label.
describe('MuscleLists', () => {
  it('lists an exercise by Works and Helps', () => {
    render(
      <MuscleLists
        rows={exerciseRows({ main: ['chest'], helps: ['front-shoulders', 'triceps-long'] })}
      />,
    );
    expect(
      within(screen.getByRole('group', { name: 'Works' })).getByRole('button', {
        name: 'Chest',
      }),
    ).toBeInTheDocument();
    const helps = within(screen.getByRole('group', { name: 'Helps' }));
    expect(helps.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Front shoulders',
      'Triceps long head',
    ]);
  });

  it('says every muscle gets work when the plan leaves none out', () => {
    const everything = planMuscles(plan, null).map((m) => ({ ...m, state: 'main' as const }));
    render(<MuscleLists rows={planRows(everything)} />);
    expect(
      screen.getByText('None. Every muscle on the figure gets some work.'),
    ).toBeInTheDocument();
  });

  it('lists plan muscles by Main work, Only helps and Not worked', () => {
    render(<MuscleLists rows={planRows(planMuscles(plan, 11))} />);
    expect(
      within(screen.getByRole('group', { name: 'Main work' })).getByRole('button', {
        name: 'Lower chest',
      }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('group', { name: 'Only helps' })).getByRole('button', {
        name: 'Triceps',
      }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('group', { name: 'Not worked' })).getByRole('button', {
        name: 'Calves',
      }),
    ).toBeInTheDocument();
  });

  it('reports the focused chip and presses it', async () => {
    const onFocusMuscle = vi.fn();
    const onPressMuscle = vi.fn();
    render(
      <MuscleLists
        rows={exerciseRows({ main: ['chest'], helps: [] })}
        onFocusMuscle={onFocusMuscle}
        onPressMuscle={onPressMuscle}
      />,
    );
    await userEvent.tab();
    expect(onFocusMuscle).toHaveBeenLastCalledWith('chest');
    await userEvent.keyboard('{Enter}');
    expect(onPressMuscle).toHaveBeenCalledWith('chest');
    await userEvent.tab();
    expect(onFocusMuscle).toHaveBeenLastCalledWith(null);
  });
});
