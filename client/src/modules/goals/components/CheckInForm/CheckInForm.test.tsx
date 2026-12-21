import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Goal } from '@nee3/shared-types';
import { CheckInForm } from './CheckInForm.tsx';

const marathon: Goal = {
  id: 1,
  userId: 1,
  title: 'Run a marathon',
  why: null,
  year: 2027,
  targetDate: null,
  targetName: null,
  planIf: null,
  planThen: null,
  homePosition: null,
  status: 'active',
  statusNote: null,
  statusAt: null,
  measure: { name: 'Longest run', unit: 'km', kind: 'latest', start: 0, target: 42 },
  currentValue: 16,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

describe('CheckInForm', () => {
  it('submits the line, the number and the direction for the day it was given', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <CheckInForm
        goal={marathon}
        localDate="2027-03-14"
        onSubmit={onSubmit}
        onCancel={() => {}}
      />,
    );

    await user.type(screen.getByLabelText('What happened'), '18 km along the river');
    await user.type(screen.getByLabelText(/Longest run, now \(km\)/), '18');
    await user.click(screen.getByRole('radio', { name: 'Closer' }));
    await user.click(screen.getByRole('button', { name: 'Save check-in' }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        localDate: '2027-03-14',
        note: '18 km along the river',
        value: 18,
        direction: 'closer',
      }),
    );
  });

  it('refuses a check-in with nothing in it', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <CheckInForm
        goal={marathon}
        localDate="2027-03-14"
        onSubmit={onSubmit}
        onCancel={() => {}}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Save check-in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /line, give the number or mark a direction/,
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('lets a chosen direction be cleared by choosing it again', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <CheckInForm
        goal={marathon}
        localDate="2027-03-14"
        onSubmit={onSubmit}
        onCancel={() => {}}
      />,
    );

    await user.type(screen.getByLabelText('What happened'), 'Rested');
    await user.click(screen.getByRole('radio', { name: 'Held' }));
    await user.click(screen.getByRole('radio', { name: 'Held' }));
    await user.click(screen.getByRole('button', { name: 'Save check-in' }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ direction: null })),
    );
  });

  it('asks for no number on a goal that has none', () => {
    render(
      <CheckInForm
        goal={{ ...marathon, measure: null, currentValue: null }}
        localDate="2027-03-14"
        onSubmit={vi.fn()}
        onCancel={() => {}}
      />,
    );
    expect(screen.queryByLabelText(/now \(km\)/)).not.toBeInTheDocument();
  });
});
