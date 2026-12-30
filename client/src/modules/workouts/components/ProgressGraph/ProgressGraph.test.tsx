import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildProgress } from '../../utils/progressSeries.ts';
import { ProgressGraph } from './ProgressGraph.tsx';

const lift = {
  kind: 'weight and reps' as const,
  oneSideAtATime: false,
  weight: 210,
  weightIsEach: false,
  targetWeight: 225,
};
const entries = [
  {
    clientId: 'workout-0001',
    startedAt: '2026-12-01T15:00:00.000Z',
    sets: [
      { side: 'both' as const, reps: 5, weight: 200 },
      { side: 'both' as const, reps: 5, weight: 200 },
      { side: 'both' as const, reps: 4, weight: 195 },
    ],
  },
  {
    clientId: 'workout-0002',
    startedAt: '2026-12-20T15:00:00.000Z',
    sets: [{ side: 'both' as const, reps: 5, weight: 205 }],
  },
];

// Intent (AETE-91, the captain): Started, Now, Next, the first and last dates, a tap callout
// with that day's weights and reps, a dashed target line, and a label that says start, now, next.
describe('ProgressGraph', () => {
  it('names started, now and next, and draws the next point hollow and the target dashed', () => {
    render(<ProgressGraph progress={buildProgress(lift, entries)} label="Weight progress" />);
    expect(
      screen.getByRole('img', {
        name: 'Weight progress: started 200 lb, now 205 lb; next 210 lb',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Started').nextSibling?.textContent).toBe('200 lb');
    expect(screen.getByText('Now').nextSibling?.textContent).toBe('205 lb');
    expect(screen.getByText('Next').nextSibling?.textContent).toBe('210 lb');
    expect(screen.getByTestId('next-point').getAttribute('fill')).toContain('surface');
    expect(screen.getByTestId('target-line').getAttribute('stroke-dasharray')).toBeTruthy();
    expect(screen.getByText(/Dec 1, 2026/)).toBeInTheDocument();
    expect(screen.getByText(/Dec 20, 2026/)).toBeInTheDocument();
  });

  it('shows that day’s weights and reps on tapping its point', async () => {
    render(<ProgressGraph progress={buildProgress(lift, entries)} label="Weight progress" />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Tue, Dec 1, 2026/ }));
    expect(screen.getByRole('status').textContent).toContain('200 lb × 5 5 · 195 lb × 4');
  });

  it('has no Next, target line or tap points in the compact line, and keeps the label', () => {
    render(
      <ProgressGraph
        variant="compact"
        progress={buildProgress({ ...lift, targetWeight: null, weight: null }, entries)}
        label="Weight progress"
      />,
    );
    expect(screen.queryByText('Started')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('next-point')).not.toBeInTheDocument();
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      'Weight progress: started 200 lb, now 205 lb',
    );
  });

  it('draws a one-side hold as a left and a right line in ink blue and moss', () => {
    const hold = {
      ...lift,
      kind: 'hold' as const,
      oneSideAtATime: true,
      weight: null,
      targetWeight: null,
    };
    const sides = [
      {
        clientId: 'workout-0001',
        startedAt: '2026-12-01T15:00:00.000Z',
        sets: [
          { side: 'left' as const, reps: 30, weight: null },
          { side: 'right' as const, reps: 28, weight: null },
        ],
      },
      {
        clientId: 'workout-0002',
        startedAt: '2026-12-20T15:00:00.000Z',
        sets: [
          { side: 'left' as const, reps: 40, weight: null },
          { side: 'right' as const, reps: 35, weight: null },
        ],
      },
    ];
    const { container } = render(
      <ProgressGraph progress={buildProgress(hold, sides)} label="Hold progress" />,
    );
    expect(
      Array.from(container.querySelectorAll('polyline')).map((line) => line.getAttribute('stroke')),
    ).toEqual(['var(--chakra-colors-ink-blue)', 'var(--chakra-colors-moss)']);
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      'Hold progress: Left started 30 s, now 40 s; Right started 28 s, now 35 s',
    );
  });
});
