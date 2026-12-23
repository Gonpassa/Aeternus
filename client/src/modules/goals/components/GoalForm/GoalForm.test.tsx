import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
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
