import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FinishSheet } from './FinishSheet.tsx';

// Intent: Finish on a workout with no logged sets says so, and does not sit on "Saving your sets".
describe('FinishSheet with nothing logged', () => {
  it('reads "No sets logged yet." once the summary has loaded empty', () => {
    render(
      <FinishSheet
        lines={[]}
        loading={false}
        offline={false}
        failed={false}
        saving={false}
        onSave={vi.fn()}
        onDiscard={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText('No sets logged yet.')).toBeVisible();
    expect(screen.queryByText(/Saving your sets/)).not.toBeInTheDocument();
  });
});

// Intent (AETE-60): a lift lifted at another weight than the plan's says so, with each weight's
// sets together.
describe('FinishSheet with a changed weight', () => {
  it('reads today’s and the plan’s weight and groups the reps by weight', () => {
    const sets = [200, 200, 200, 185, 185].map((weight, i) => ({
      side: 'both' as const,
      reps: i === 2 ? 3 : 5,
      weight,
    }));
    render(
      <FinishSheet
        lines={[
          {
            exerciseId: 1,
            name: 'Bench press',
            sets,
            outcome: 'kept',
            weight: 185,
            planWeight: 200,
            nextWeight: 185,
          },
        ]}
        loading={false}
        offline={false}
        failed={false}
        saving={false}
        onSave={vi.fn()}
        onDiscard={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText('Today 185 lb, plan 200 lb')).toBeVisible();
    expect(screen.getByText('200 lb: 5 5 3 · 185 lb: 5 5')).toBeVisible();
    expect(screen.getByText('Next time: 185 lb')).toBeVisible();
  });

  // A set left empty has no weight; it must not read "null lb".
  it('puts a leading empty set with the first weighted set and never writes null', () => {
    const sets = [
      { side: 'both' as const, reps: null, weight: null },
      { side: 'both' as const, reps: 5, weight: 200 },
      { side: 'both' as const, reps: null, weight: null },
      { side: 'both' as const, reps: 5, weight: 185 },
    ];
    render(
      <FinishSheet
        lines={[
          {
            exerciseId: 1,
            name: 'Bench press',
            sets,
            outcome: 'kept',
            weight: 185,
            planWeight: 200,
            nextWeight: 185,
          },
        ]}
        loading={false}
        offline={false}
        failed={false}
        saving={false}
        onSave={vi.fn()}
        onDiscard={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText('200 lb: - 5 - · 185 lb: 5')).toBeVisible();
    expect(screen.queryByText(/null/)).not.toBeInTheDocument();
  });
});
