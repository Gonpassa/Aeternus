import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import type { Routine } from '@nee3/shared-types';

const mockChoice = vi.fn();

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));
vi.mock('../../hooks/useWorkoutChoice.ts', () => ({ useWorkoutChoice: () => mockChoice() }));

const { WorkoutsHome } = await import('./WorkoutsHome.tsx');

const routine = (id: number, name: string): Routine => ({
  id,
  name,
  slots: [{ id: id * 10, exerciseId: 1 }],
});
const chest = routine(1, 'Chest day');
const legs = routine(2, 'Leg day');

const startRoutine = vi.fn();
const run = vi.fn();
const reset = vi.fn();
const withChoice = (openRoutine: Routine | null) =>
  mockChoice.mockReturnValue({
    loading: false,
    plan: {},
    startRoutine,
    openRoutine,
    replaceOpen: { run, reset, loading: false, failed: false },
    choice: {
      routine: chest,
      resuming: Boolean(openRoutine),
      others: [legs],
      start: vi.fn(),
    },
  });

// Intent: starting another routine while a workout is open asks "discard the open workout and
// start this?" first, so the user never meets a workout they left behind.
describe('WorkoutsHome starting another routine', () => {
  beforeEach(() => {
    startRoutine.mockReset();
    run.mockReset();
    reset.mockReset();
  });

  it('starts at once when no workout is open', async () => {
    withChoice(null);
    render(<WorkoutsHome />);
    // The first Start belongs to the routine next in turn, the second to Leg day.
    await userEvent.click(screen.getAllByRole('button', { name: 'Start' })[1] as HTMLElement);
    expect(startRoutine).toHaveBeenCalledWith(legs);
  });

  it('asks before discarding the open workout, and starts only when confirmed', async () => {
    withChoice(chest);
    render(<WorkoutsHome />);
    await userEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(startRoutine).not.toHaveBeenCalled();
    expect(
      screen.getByText(/Discard the open Chest day workout and start Leg day\?/),
    ).toBeInTheDocument();
    expect(run).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Discard and start' }));
    expect(run).toHaveBeenCalledWith(legs);
  });

  it('keeps the open workout when the question is declined', async () => {
    withChoice(chest);
    render(<WorkoutsHome />);
    await userEvent.click(screen.getByRole('button', { name: 'Start' }));
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    expect(run).not.toHaveBeenCalled();
    expect(screen.queryByText(/Discard the open/)).not.toBeInTheDocument();
  });
});

// Intent: a plan with no routines says so and points to the plan page, rather than showing an
// empty page.
describe('WorkoutsHome with no routines', () => {
  it('says there are no routines and links to the plan', () => {
    mockChoice.mockReturnValue({
      loading: false,
      plan: {},
      startRoutine,
      openRoutine: null,
      replaceOpen: { run, reset, loading: false, failed: false },
      choice: null,
    });
    render(<WorkoutsHome />);
    expect(screen.getByText('You have no routines yet. Add them on the plan page.')).toBeVisible();
    screen
      .getAllByRole('link', { name: 'Your plan' })
      .forEach((link) => expect(link).toHaveAttribute('href', '/workouts/plan'));
    expect(screen.queryByRole('button', { name: 'Start' })).not.toBeInTheDocument();
  });
});
