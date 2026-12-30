import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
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

// Intent (AETE-91, the captain): a Progress card hidden before a first finished workout.
describe('ProgressCard', () => {
  it('shows nothing before a first finished workout', () => {
    mockProgress.mockReturnValue({ data: [] });
    const { container } = render(<ProgressCard exercise={exercise(1, 'Bench press')} />);
    expect(container.textContent).toBe('');
  });

  it('draws a lift’s weight with its Next', () => {
    mockProgress.mockReturnValue(done);
    render(<ProgressCard exercise={exercise(1, 'Bench press', { weight: 215 })} />);
    expect(screen.getByRole('heading', { name: 'Progress' })).toBeInTheDocument();
    expect(screen.getByText('Next').nextSibling?.textContent).toBe('215 lb');
    expect(screen.getByText('Now').nextSibling?.textContent).toBe('210 lb');
  });

  it('draws a reps-only exercise by its best set', () => {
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
    expect(screen.getByText('Now').nextSibling?.textContent).toBe('9 reps');
  });
});
