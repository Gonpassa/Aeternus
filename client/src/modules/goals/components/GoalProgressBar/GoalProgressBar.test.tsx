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

  it('prints what the bar measures before its reading when asked to', () => {
    render(
      <GoalProgressBar
        name="Internal rotation, lower side"
        showName
        reading={{ fraction: 0.36, label: '9 of 25°', pills: { total: 25, filled: 9 } }}
      />,
    );

    expect(screen.getByText('Internal rotation, lower side · 9 of 25°')).toBeInTheDocument();
  });
});
