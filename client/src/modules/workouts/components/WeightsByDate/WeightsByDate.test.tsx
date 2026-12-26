import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

const mockWeights = vi.fn();
vi.mock('../../api/historyHooks.ts', () => ({ useExerciseWeights: () => mockWeights() }));

const { WeightsByDate } = await import('./WeightsByDate.tsx');

// Intent (the captain, AETE-33): each exercise's own page shows its weight by date.
describe('WeightsByDate', () => {
  it('lists the weight of each finished workout in the order given', () => {
    mockWeights.mockReturnValue({
      data: [
        { clientId: 'workout-0002', startedAt: '2026-12-22T15:00:00.000Z', weight: 205 },
        { clientId: 'workout-0001', startedAt: '2026-12-19T15:00:00.000Z', weight: 200 },
      ],
    });
    render(<WeightsByDate exerciseId={1} weightIsEach={false} />);
    expect(screen.getByRole('heading', { name: 'Weight by date' })).toBeTruthy();
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      expect.stringContaining('205 lb'),
      expect.stringContaining('200 lb'),
    ]);
  });

  it('writes a dumbbell weight as each', () => {
    mockWeights.mockReturnValue({
      data: [{ clientId: 'workout-0001', startedAt: '2026-12-19T15:00:00.000Z', weight: 70 }],
    });
    render(<WeightsByDate exerciseId={1} weightIsEach />);
    expect(screen.getByText('70 lb each')).toBeTruthy();
  });

  it('shows nothing for an exercise not yet done', () => {
    mockWeights.mockReturnValue({ data: [] });
    const { container } = render(<WeightsByDate exerciseId={1} weightIsEach={false} />);
    expect(container.textContent).toBe('');
  });
});
