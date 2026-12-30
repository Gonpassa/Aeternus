import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { exercise } from '../testPlan.ts';

const mockProgress = vi.fn();
vi.mock('../../api/historyHooks.ts', () => ({ useExerciseProgress: () => mockProgress() }));

const { ProgressCard } = await import('./ProgressCard.tsx');

const done = {
  data: [
    {
      clientId: 'workout-0001',
      startedAt: '2026-12-01T15:00:00.000Z',
      sets: [{ side: 'both', reps: 5, weight: 200 }],
    },
    {
      clientId: 'workout-0002',
      startedAt: '2026-12-20T15:00:00.000Z',
      sets: [{ side: 'both', reps: 3, weight: 210 }],
    },
  ],
};

// Intent (AETE-91, the captain): a Progress card hidden before a first finished workout, and a
// Weight / Estimated one-rep max switch on it for a lift (measure=switch).
describe('ProgressCard', () => {
  it('shows nothing before a first finished workout', () => {
    mockProgress.mockReturnValue({ data: [] });
    const { container } = render(<ProgressCard exercise={exercise(1, 'Bench press')} />);
    expect(container.textContent).toBe('');
  });

  it('switches a lift to its estimated one-rep max, which has no Next', async () => {
    mockProgress.mockReturnValue(done);
    render(<ProgressCard exercise={exercise(1, 'Bench press', { weight: 215 })} />);
    expect(screen.getByRole('heading', { name: 'Progress' })).toBeInTheDocument();
    expect(screen.getByText('Next')).toBeInTheDocument();
    expect(screen.getByText('210 lb', { selector: 'span' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('radio', { name: 'Estimated one-rep max' }));
    // 210 lb x (1 + 3/30) = 231.
    expect(screen.getByText('231 lb')).toBeInTheDocument();
    expect(screen.queryByText('Next')).not.toBeInTheDocument();
  });

  it('has no switch for a reps-only exercise', () => {
    mockProgress.mockReturnValue({
      data: [
        {
          clientId: 'workout-0001',
          startedAt: '2026-12-01T15:00:00.000Z',
          sets: [{ side: 'both', reps: 9, weight: null }],
        },
      ],
    });
    render(<ProgressCard exercise={exercise(2, 'Pull-up', { kind: 'reps', weight: null })} />);
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
    expect(screen.getByText('Now').nextSibling?.textContent).toBe('9 reps');
  });
});
