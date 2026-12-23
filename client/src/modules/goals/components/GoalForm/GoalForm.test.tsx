import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import type { Goal } from '@nee3/shared-types';
import userEvent from '@testing-library/user-event';
import { GoalForm } from './GoalForm.tsx';

// Inside the year-start window the form starts on the year being started, and still offers the
// current year.
describe('GoalForm year', () => {
  it('starts on defaultYear while thisYear stays the first option', async () => {
    render(<GoalForm thisYear={2026} defaultYear={2027} onSubmit={vi.fn()} />);

    const year = screen.getByRole('combobox', { name: /year/i });
    // The trigger also holds a hidden span per option for sizing, so read the shown value.
    expect(year.querySelector('[data-part="value-text"]')).toHaveTextContent(/^2027$/);
    await userEvent.click(year);
    expect(await screen.findByRole('option', { name: '2026' })).toBeInTheDocument();
  });
});

describe('GoalForm trackers', () => {
  it('adds a tracker whose number field drives progress and submits it', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<GoalForm thisYear={2027} onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Goal'), 'Run a marathon');
    await user.click(screen.getByRole('button', { name: 'Add tracker' }));
    await user.type(screen.getByLabelText('Tracker name'), 'Longest run');
    await user.type(screen.getByLabelText('Field name'), 'Distance');
    await user.type(screen.getByLabelText('Unit'), 'km');
    await user.click(screen.getByRole('checkbox', { name: /drives the goal.s progress/ }));
    await user.type(screen.getByLabelText('Starting at'), '0');
    await user.type(screen.getByLabelText('Aiming for'), '42');
    await user.click(screen.getByRole('button', { name: 'Set goal' }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          trackers: [
            {
              name: 'Longest run',
              fields: [
                {
                  name: 'Distance',
                  kind: 'number',
                  unit: 'km',
                  progress: { kind: 'latest', start: 0, target: 42 },
                },
              ],
            },
          ],
        }),
      ),
    );
  });

  it('cannot start a second progress field when the goal already has one', async () => {
    const user = userEvent.setup();
    const goal = { id: 1, year: 2027, progress: { fieldId: 1 }, title: 'x' } as unknown as Goal;
    render(<GoalForm thisYear={2027} goal={goal} onSubmit={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Add tracker' }));

    expect(screen.getByRole('checkbox', { name: /drives the goal.s progress/ })).toBeDisabled();
  });
});
