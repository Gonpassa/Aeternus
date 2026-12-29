import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RestBar } from './RestBar.tsx';
import type { ActiveWorkout } from '../../utils/workoutLogic.ts';

const since = '2026-12-20T10:00:00.000Z';
const workout = (overrides: Partial<ActiveWorkout>): ActiveWorkout => ({
  clientId: 'workout-client-id-0001',
  routineId: 1,
  routineName: 'Back and chest',
  startedAt: since,
  cards: [],
  sets: {},
  hold: null,
  rest: { since, label: 'Bench press · set 1 · 5 reps' },
  ...overrides,
});
const after = (seconds: number) => Date.parse(since) + seconds * 1000;

// Intent: rest counts up from the saved time with no end, turns green at 3:00 for
// every exercise, and the X ends it.
describe('RestBar', () => {
  it('counts up from the saved time and is not done before 3:00', () => {
    render(<RestBar active={workout({})} now={after(179)} holdLabel="" onClose={vi.fn()} />);
    expect(screen.getByText('2:59')).toBeInTheDocument();
    expect(screen.getByRole('timer')).toHaveAttribute('data-state', 'rest');
  });

  it('turns green at 3:00 and keeps counting past it', () => {
    const { rerender } = render(
      <RestBar active={workout({})} now={after(180)} holdLabel="" onClose={vi.fn()} />,
    );
    expect(screen.getByRole('timer')).toHaveAttribute('data-state', 'rest-done');
    rerender(<RestBar active={workout({})} now={after(612)} holdLabel="" onClose={vi.fn()} />);
    expect(screen.getByText('10:12')).toBeInTheDocument();
  });

  it('ends the rest with the X', async () => {
    const onClose = vi.fn();
    render(<RestBar active={workout({})} now={after(5)} holdLabel="" onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'End rest' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows a running hold dark, and the X cancels it', async () => {
    const onClose = vi.fn();
    render(
      <RestBar
        active={workout({ rest: null, hold: { key: '2-1-left', startedAt: since } })}
        now={after(12)}
        holdLabel="Side plank"
        onClose={onClose}
      />,
    );
    expect(screen.getByRole('timer')).toHaveAttribute('data-state', 'hold');
    expect(screen.getByText('Hold · Side plank')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel hold' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows nothing when no rest or hold runs', () => {
    render(
      <RestBar active={workout({ rest: null })} now={after(1)} holdLabel="" onClose={vi.fn()} />,
    );
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
  });

  // Intent: AETE-66 - on a desktop the timer is a card under the figure, with the same words,
  // colours and X, and never pinned over the sidebar.
  it('keeps its words, colour and X as a card in the page flow', async () => {
    const onClose = vi.fn();
    render(<RestBar active={workout({})} now={after(180)} holdLabel="" onClose={onClose} card />);
    const timer = screen.getByRole('timer');
    expect(timer).toHaveAttribute('data-state', 'rest-done');
    expect(timer).toHaveTextContent('Rest · Bench press · set 1 · 5 reps');
    expect(screen.getByText('3:00')).toBeInTheDocument();
    expect(getComputedStyle(timer).position).not.toBe('fixed');
    await userEvent.click(screen.getByRole('button', { name: 'End rest' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('stays pinned to the bottom as a bar', () => {
    render(<RestBar active={workout({})} now={after(5)} holdLabel="" onClose={vi.fn()} />);
    expect(getComputedStyle(screen.getByRole('timer')).position).toBe('fixed');
  });
});
