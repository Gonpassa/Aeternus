import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Exercise } from '@nee3/shared-types';
import { ExerciseCard } from './ExerciseCard.tsx';
import type { ActiveWorkout } from '../../utils/workoutLogic.ts';

const bench: Exercise = {
  id: 1,
  name: 'Bench press',
  kind: 'weight and reps',
  sets: 5,
  setsRight: null,
  oneSideAtATime: false,
  range: { min: 5, max: 5 },
  weight: 200,
  weightIsEach: false,
  note: null,
  goesUpOnItsOwn: true,
  muscles: null,
};

const active = (sets: ActiveWorkout['sets']): ActiveWorkout => ({
  clientId: 'workout-client-id-0001',
  routineId: 1,
  routineName: 'Back and chest',
  startedAt: '2026-12-20T10:00:00.000Z',
  cards: [],
  sets,
  hold: null,
  rest: null,
});

const renderCard = (
  exercise: Exercise,
  sets: ActiveWorkout['sets'],
  handlers: {
    onTap?: () => void;
    onEditSet?: () => void;
    onEditWeight?: () => void;
    onSaveWeight?: (weight: number) => void;
    onRemove?: () => void;
    weights?: Record<number, number>;
  } = {},
) =>
  render(
    <ExerciseCard
      exercise={exercise}
      active={{ ...active(sets), weights: handlers.weights }}
      now={0}
      onTap={handlers.onTap ?? vi.fn()}
      onEditSet={handlers.onEditSet ?? vi.fn()}
      onEditWeight={handlers.onEditWeight ?? vi.fn()}
      onSwap={vi.fn()}
      onRemove={handlers.onRemove}
      onSaveWeight={handlers.onSaveWeight ?? vi.fn()}
    />,
  );

// Intent (ADR 0019): a set below its range reads fewer reps, never failed.
describe('ExerciseCard', () => {
  it('reads a short set as fewer reps and never as failed', () => {
    renderCard(bench, { '1-1-both': { reps: 4, loggedAt: '2026-12-20T10:01:00.000Z' } });
    expect(
      screen.getByRole('button', { name: 'Bench press set 1: 4 reps, fewer reps' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/fail|miss/i)).not.toBeInTheDocument();
  });

  it('sends the tapped set number and side', async () => {
    const onTap = vi.fn();
    renderCard(bench, {}, { onTap });
    await userEvent.click(screen.getByRole('button', { name: 'Bench press set 3: empty' }));
    expect(onTap).toHaveBeenCalledWith(3, 'both');
  });

  it('asks for the weight first when a lift has none', async () => {
    const onSaveWeight = vi.fn();
    renderCard({ ...bench, weight: null }, {}, { onSaveWeight });
    expect(screen.queryByRole('button', { name: /set 1/ })).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Weight in lb'), '135');
    await userEvent.click(screen.getByRole('button', { name: 'Save weight' }));
    expect(onSaveWeight).toHaveBeenCalledWith(135);
  });

  // Intent (AETE-60): the chip leaves the weight to a button, which shows today's weight with
  // the plan's beside it when they differ.
  it('shows the weight on a button, with the plan weight when today differs', async () => {
    const onEditWeight = vi.fn();
    renderCard(bench, {}, { onEditWeight, weights: { 1: 185 } });
    expect(screen.getByText('5×5')).toBeInTheDocument();
    expect(screen.getByText('plan 200 lb')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Bench press weight 185 lb' }));
    expect(onEditWeight).toHaveBeenCalled();
  });

  it('writes dumbbells as each and shows no plan weight when it matches', () => {
    renderCard({ ...bench, weight: 50, weightIsEach: true }, {});
    expect(screen.getByRole('button', { name: 'Bench press weight 50 lb each' })).toBeVisible();
    expect(screen.queryByText(/^plan /)).not.toBeInTheDocument();
  });

  it('shows a set done at another weight than the plan’s under its circle', () => {
    renderCard(bench, {
      '1-1-both': { reps: 5, weight: 185, loggedAt: '2026-12-20T10:01:00.000Z' },
      '1-2-both': { reps: 5, weight: 200, loggedAt: '2026-12-20T10:02:00.000Z' },
    });
    expect(screen.getAllByText('185')).toHaveLength(1);
    expect(
      screen.getByRole('button', { name: 'Bench press set 1: 5 reps at 185 lb' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bench press set 2: 5 reps' })).toBeInTheDocument();
    expect(screen.queryByText('200')).not.toBeInTheDocument();
  });

  // Intent (AETE-60, open-set answer pencil): the pencil turns taps into opening sets until Done.
  it('opens a set instead of logging it between the pencil and Done', async () => {
    const onTap = vi.fn();
    const onEditSet = vi.fn();
    renderCard(bench, {}, { onTap, onEditSet });
    await userEvent.click(screen.getByRole('button', { name: 'Change sets of Bench press' }));
    expect(screen.getByText('Tap a set to change it.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Bench press set 2: empty' }));
    expect(onEditSet).toHaveBeenCalledWith(2, 'both');
    expect(onTap).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Done' }));
    await userEvent.click(screen.getByRole('button', { name: 'Bench press set 2: empty' }));
    expect(onTap).toHaveBeenCalledWith(2, 'both');
  });

  // Intent (AETE-109): an exercise added for today can be taken back out, drawn only when the
  // screen passes onRemove.
  it('shows Remove from today only when given onRemove and calls it', async () => {
    const onRemove = vi.fn();
    const { unmount } = renderCard(bench, {});
    expect(screen.queryByRole('button', { name: 'Remove from today' })).not.toBeInTheDocument();
    unmount();
    renderCard(bench, {}, { onRemove });
    await userEvent.click(screen.getByRole('button', { name: 'Remove from today' }));
    expect(onRemove).toHaveBeenCalledOnce();
  });
});
