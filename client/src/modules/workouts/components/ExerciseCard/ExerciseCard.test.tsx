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
  handlers: { onTap?: () => void; onSaveWeight?: (weight: number) => void } = {},
) =>
  render(
    <ExerciseCard
      exercise={exercise}
      active={active(sets)}
      now={0}
      onTap={handlers.onTap ?? vi.fn()}
      onSwap={vi.fn()}
      onSaveWeight={handlers.onSaveWeight ?? vi.fn()}
    />,
  );

// Intent (ADR 0019 and AETE-33): a set below its range reads fewer reps, never failed.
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
});
