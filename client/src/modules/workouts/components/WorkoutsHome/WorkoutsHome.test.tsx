import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import type { Routine } from '@nee3/shared-types';
import { plan as testPlan } from '../testPlan.ts';
import { breakpoints } from '../../../../styling/breakpoints.ts';

const mockChoice = vi.fn();
const mockMedia = vi.fn<(query: string) => boolean>();

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));
vi.mock('../../../../styling/useMediaQuery.ts', () => ({
  useMediaQuery: (query: string) => mockMedia(query),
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

const widths = (lg: boolean, xl: boolean) =>
  mockMedia.mockImplementation((query) =>
    query === breakpoints.from('xl') ? xl : query === breakpoints.from('lg') && lg,
  );

beforeEach(() => widths(false, false));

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

const backAndChest = testPlan.routines[0] as Routine;
const legs2 = testPlan.routines[1] as Routine;
const desktopChoice = (resuming: boolean) =>
  mockChoice.mockReturnValue({
    loading: false,
    plan: testPlan,
    startRoutine,
    openRoutine: resuming ? backAndChest : null,
    replaceOpen: { run, reset, loading: false, failed: false },
    choice: { routine: backAndChest, resuming, others: [legs2], start: vi.fn() },
  });

// Intent: from 1024 px the home page is two columns: the first routine's exercises in
// rows, the other routines with their exercise names, and the muscles beside them.
describe('WorkoutsHome on a desktop window', () => {
  it('lists the first routine exercise by exercise in columns from 1280 px', () => {
    widths(true, true);
    desktopChoice(false);
    render(<WorkoutsHome />);
    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('Bench press200 lb5×5');
    expect(rows[1]).toHaveTextContent('Pull-upbodyweight3×8–10');
    expect(screen.queryByRole('link', { name: /Bench press/ })).not.toBeInTheDocument();
  });

  it('puts weight and sets on a second line from 1024 to 1279 px', () => {
    widths(true, false);
    desktopChoice(false);
    render(<WorkoutsHome />);
    expect(screen.getByText('200 lb · 5×5')).toBeVisible();
    expect(screen.getByText('bodyweight · 3×8–10')).toBeVisible();
  });

  it('names the exercises of every other routine in one muted line, in turn order', () => {
    widths(true, true);
    const twoLifts: Routine = {
      id: 12,
      name: 'Pull',
      slots: [
        { id: 200, exerciseId: 3 },
        { id: 201, exerciseId: 2 },
      ],
    };
    mockChoice.mockReturnValue({
      loading: false,
      plan: { ...testPlan, routines: [backAndChest, twoLifts] },
      startRoutine,
      openRoutine: null,
      replaceOpen: { run, reset, loading: false, failed: false },
      choice: { routine: backAndChest, resuming: false, others: [twoLifts], start: vi.fn() },
    });
    render(<WorkoutsHome />);
    expect(screen.getByText('Lat pulldown · Pull-up')).toBeVisible();
  });

  it('shows the muscles of the first routine and moves the plan links to the header', () => {
    widths(true, true);
    desktopChoice(true);
    render(<WorkoutsHome />);
    expect(screen.getByRole('heading', { name: 'Muscles in Back and chest' })).toBeVisible();
    expect(screen.getByText('Main work')).toBeVisible();
    expect(screen.getByText('Helps')).toBeVisible();
    const links = screen.getAllByRole('link', { name: 'Your plan' });
    expect(links).toHaveLength(1);
    const inOrder = [...document.querySelectorAll('a, h2')];
    const firstCard = screen.getByRole('heading', { name: 'Back and chest' });
    expect(inOrder.indexOf(links[0] as HTMLElement)).toBeLessThan(inOrder.indexOf(firstCard));
    expect(screen.getByRole('button', { name: 'Resume' })).toBeVisible();
  });

  it('keeps the phone layout under 1024 px', () => {
    desktopChoice(false);
    render(<WorkoutsHome />);
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Muscles in/ })).not.toBeInTheDocument();
  });

  it('has no muscles column without routines', () => {
    widths(true, true);
    mockChoice.mockReturnValue({
      loading: false,
      plan: testPlan,
      startRoutine,
      openRoutine: null,
      replaceOpen: { run, reset, loading: false, failed: false },
      choice: null,
    });
    render(<WorkoutsHome />);
    expect(screen.queryByRole('heading', { name: /Muscles in/ })).not.toBeInTheDocument();
  });
});
