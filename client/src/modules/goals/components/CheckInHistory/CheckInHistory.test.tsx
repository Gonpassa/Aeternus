import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import type { GoalCheckIn } from '@nee3/shared-types';
import { CheckInHistory } from './CheckInHistory.tsx';

const checkIn = (id: number, direction: GoalCheckIn['direction']): GoalCheckIn => ({
  id,
  goalId: 1,
  localDate: `2027-03-${String(id).padStart(2, '0')}`,
  note: null,
  value: null,
  direction,
  createdAt: '2027-03-01T12:00:00.000Z',
});

// ADR 0019: nothing counts a run of check-ins, so the strip's label carries no number.
describe('CheckInHistory direction strip', () => {
  it('labels the strip without a count and draws one dot per marked check-in', () => {
    render(
      <CheckInHistory
        checkIns={[checkIn(3, 'closer'), checkIn(2, 'drifted'), checkIn(1, 'held')]}
        measure={null}
      />,
    );

    const strip = screen.getByLabelText('Recent directions');
    expect(within(strip).getByText('Recent')).toBeInTheDocument();
    expect(within(strip).queryByText(/\d/)).not.toBeInTheDocument();
    expect(within(strip).getAllByRole('img')).toHaveLength(3);
  });
});
