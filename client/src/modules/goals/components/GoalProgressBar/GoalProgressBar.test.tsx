import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { GoalProgressBar } from './GoalProgressBar.tsx';

// Progress is drawn as pills, one per step: three books are three pills.
describe('GoalProgressBar', () => {
  it('draws one pill per step and fills as many as are done', () => {
    render(
      <GoalProgressBar
        name="Books"
        reading={{ fraction: 2 / 3, label: '1 book to go', pills: { total: 3, filled: 2 } }}
      />,
    );

    const bar = screen.getByRole('progressbar', { name: 'Books' });
    const pills = Array.from(bar.children);
    expect(pills.map((pill) => pill.getAttribute('data-filled'))).toEqual([
      'true',
      'true',
      'false',
    ]);
    expect(screen.getByText('1 book to go')).toBeInTheDocument();
  });
});
