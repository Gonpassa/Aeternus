import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { plan } from '../testPlan.ts';
import { PlanPage } from './PlanPage.tsx';

const state = vi.hoisted(() => ({ plan: null as unknown, startStarter: vi.fn() }));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/x">{children}</a>,
}));
vi.mock('../../api/workoutHooks.ts', () => {
  const idle = () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false });
  return {
    useWorkoutPlan: () => ({ data: state.plan, isPending: false, isError: false }),
    useImportPlanFile: idle,
    useStarterPlan: () => ({ mutate: state.startStarter, isPending: false }),
    useCreateRoutine: idle,
    useCreateExercise: idle,
    useRenameRoutine: idle,
    useDeleteRoutine: idle,
    useOrderRoutines: idle,
    useCreateSlot: idle,
    useDeleteSlot: idle,
    useOrderSlots: idle,
  };
});

describe('PlanPage', () => {
  it('lists routines in turn order and switches Edit mode with Edit and Done', async () => {
    state.plan = plan;
    render(<PlanPage tab="routines" onTabChange={vi.fn()} />);
    expect(screen.getByText('Routines take turns in this order.')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Back and chest',
      'Legs',
      'Muscles in your plan',
    ]);
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('textbox', { name: 'Name of Legs' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('textbox', { name: 'Name of Legs' })).not.toBeInTheDocument();
  });

  it('keeps Load a plan file and New routine on an empty plan', () => {
    state.plan = { exercises: [], routines: [] };
    render(<PlanPage tab="routines" onTabChange={vi.fn()} />);
    expect(screen.getByText('No routines yet.')).toBeInTheDocument();
    expect(screen.getByText('Load a plan file')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New routine' })).toBeInTheDocument();
  });

  // AETE-90: an empty plan offers the starter plan beside Load a plan file.
  it('loads the starter plan from the empty plan', async () => {
    state.plan = { exercises: [], routines: [] };
    render(<PlanPage tab="routines" onTabChange={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Use the starter plan' }));
    expect(state.startStarter).toHaveBeenCalledTimes(1);
  });

  it('lists the library A to Z with a chip per routine using each, or Not in a routine', () => {
    state.plan = plan;
    render(<PlanPage tab="exercises" onTabChange={vi.fn()} />);
    const links = screen.getAllByRole('link').slice(1);
    expect(links.map((link) => link.textContent)).toEqual([
      'Bench press5×5 · 200 lbBack and chestLegs',
      'Lat pulldown5×5 · 120 lbNot in a routine',
      'Pull-up3×8–10Back and chest',
      'Squat5×5 · 200 lbNot in a routine',
    ]);
  });

  // Intent: AETE-65 spec 11 - on a phone the muscles card is at the bottom on both tabs.
  it('ends both tabs with the muscles card', () => {
    state.plan = plan;
    const { container, rerender } = render(<PlanPage tab="routines" onTabChange={vi.fn()} />);
    // The page is one column; its last block is the card.
    const last = () =>
      container.querySelector('h1')!.parentElement!.parentElement!.lastElementChild;
    const heading = { name: 'Muscles in your plan' };
    expect(within(last() as HTMLElement).getByRole('heading', heading)).toBeInTheDocument();
    rerender(<PlanPage tab="exercises" onTabChange={vi.fn()} />);
    expect(within(last() as HTMLElement).getByRole('heading', heading)).toBeInTheDocument();
  });
});
