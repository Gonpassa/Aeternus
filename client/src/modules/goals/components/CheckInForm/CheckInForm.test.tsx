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
  quote: null,
  homePosition: null,
  status: 'active',
  statusNote: null,
  statusAt: null,
  progress: {
    trackerId: 1,
    fieldId: 1,
    name: 'Longest run',
    fieldKind: 'number',
    unit: 'km',
    kind: 'latest',
    start: 0,
    target: 42,
    current: 16,
  },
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
    await user.type(screen.getByLabelText('Longest run, now'), '18');
    await user.click(screen.getByRole('radio', { name: 'Closer' }));
    await user.click(screen.getByRole('button', { name: 'Save check-in' }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        localDate: '2027-03-14',
        note: '18 km along the river',
        reading: { value: 18, right: null },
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

  it('asks a pair progress field for both sides and saves them as one reading', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const hips: Goal = {
      ...marathon,
      progress: {
        trackerId: 2,
        fieldId: 2,
        name: 'Internal rotation',
        fieldKind: 'pair',
        unit: '°',
        kind: 'latest',
        start: 15,
        target: 40,
        current: 15,
      },
    };
    render(
      <CheckInForm goal={hips} localDate="2027-03-14" onSubmit={onSubmit} onCancel={() => {}} />,
    );

    await user.type(screen.getByLabelText('Internal rotation, now, left'), '24');
    await user.click(screen.getByRole('button', { name: 'Save check-in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Give both sides, or neither.');
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Internal rotation, now, right'), '30');
    await user.click(screen.getByRole('button', { name: 'Save check-in' }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        localDate: '2027-03-14',
        note: null,
        reading: { value: 24, right: 30 },
        direction: null,
      }),
    );
  });

  it('asks for no number on a goal that has none', () => {
    render(
      <CheckInForm
        goal={{ ...marathon, progress: null }}
        localDate="2027-03-14"
        onSubmit={vi.fn()}
        onCancel={() => {}}
      />,
    );
    expect(screen.queryByLabelText('Longest run, now')).not.toBeInTheDocument();
  });
});
