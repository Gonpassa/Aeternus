import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { GoalDetail, Tracker } from '@nee3/shared-types';

const mockDeleteReading = vi.fn();
const mockCreateReading = vi.fn();
const mockUpdateTracker = vi.fn();

vi.mock('../../api/goalHooks.ts', () => ({
  useCreateReading: () => ({ mutateAsync: mockCreateReading }),
  useDeleteReading: () => ({ mutate: mockDeleteReading }),
  useUpdateTracker: () => ({ mutateAsync: mockUpdateTracker }),
  useDeleteTracker: () => ({ mutate: vi.fn(), isPending: false }),
}));

const { TrackerSection } = await import('./TrackerSection.tsx');

const hips: Tracker = {
  id: 7,
  goalId: 1,
  name: 'Hip rotation',
  position: 0,
  fields: [
    {
      id: 10,
      trackerId: 7,
      name: 'Internal rotation',
      kind: 'pair',
      unit: '°',
      position: 0,
      progress: null,
    },
    {
      id: 11,
      trackerId: 7,
      name: 'External rotation',
      kind: 'pair',
      unit: '°',
      position: 1,
      progress: null,
    },
  ],
  // Newest first, as the server sends them. The newer reading holds the internal rotation only.
  readings: [
    {
      id: 2,
      trackerId: 7,
      localDate: '2027-03-14',
      createdAt: '2027-03-14T12:00:00.000Z',
      values: [{ fieldId: 10, value: 26, right: 31 }],
    },
    {
      id: 1,
      trackerId: 7,
      localDate: '2027-03-07',
      createdAt: '2027-03-07T12:00:00.000Z',
      values: [
        { fieldId: 10, value: 24, right: 30 },
        { fieldId: 11, value: 32, right: 38 },
      ],
    },
  ],
};

const goal = (status: GoalDetail['status']) => ({ id: 1, status, trackers: [hips] }) as GoalDetail;

describe('TrackerSection', () => {
  it('lists each field under the tracker name with its kind and unit', () => {
    render(<TrackerSection goal={goal('active')} tracker={hips} localDate="2027-03-21" />);

    expect(screen.getByText('Internal rotation · left and right pair, °')).toBeInTheDocument();
    expect(screen.getByText('External rotation · left and right pair, °')).toBeInTheDocument();
  });

  beforeEach(() => {
    mockDeleteReading.mockReset();
    mockCreateReading.mockReset();
    mockUpdateTracker.mockReset();
  });

  it('lists the readings in the order given, with a dash for a field a reading left out', () => {
    render(<TrackerSection goal={goal('active')} tracker={hips} localDate="2027-03-15" />);

    const rows = within(screen.getByRole('table', { name: 'Hip rotation readings' })).getAllByRole(
      'row',
    );
    expect(rows.map((row) => row.textContent)).toEqual([
      'DateInternal rotationExternal rotation',
      'Mar 14, 2027L 26° · R 31°—',
      'Mar 7, 2027L 24° · R 30°L 32° · R 38°',
    ]);
  });

  it('deletes the reading whose row was chosen', async () => {
    render(<TrackerSection goal={goal('active')} tracker={hips} localDate="2027-03-15" />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Delete the reading from Mar 14, 2027' }),
    );

    expect(mockDeleteReading).toHaveBeenCalledWith(2);
  });

  it('offers no way to add, delete or edit once the goal has ended', () => {
    render(<TrackerSection goal={goal('achieved')} tracker={hips} localDate="2027-03-15" />);

    expect(screen.queryByRole('button', { name: 'Add reading' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit tracker' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Delete the reading/ })).not.toBeInTheDocument();
    expect(screen.getByText('Mar 14, 2027')).toBeInTheDocument();
  });

  it('adds a reading dated today from the values typed', async () => {
    mockCreateReading.mockResolvedValue(undefined);
    render(<TrackerSection goal={goal('active')} tracker={hips} localDate="2027-03-15" />);

    await userEvent.click(screen.getByRole('button', { name: 'Add reading' }));
    await userEvent.type(screen.getByLabelText('Internal rotation, left'), '27');
    await userEvent.type(screen.getByLabelText('Internal rotation, right'), '32');
    await userEvent.click(screen.getByRole('button', { name: 'Save reading' }));

    expect(mockCreateReading).toHaveBeenCalledWith({
      localDate: '2027-03-15',
      values: [{ fieldId: 10, value: 27, right: 32 }],
    });
  });

  it('sends a renamed tracker and a moved target as one update', async () => {
    mockUpdateTracker.mockResolvedValue(undefined);
    const run: Tracker = {
      ...hips,
      name: 'Longest run',
      fields: [
        {
          id: 10,
          trackerId: 7,
          name: 'Distance',
          kind: 'number',
          unit: 'km',
          position: 0,
          progress: { kind: 'latest', start: 0, target: 42 },
        },
      ],
      readings: [],
    };
    render(<TrackerSection goal={goal('active')} tracker={run} localDate="2027-03-15" />);

    await userEvent.click(screen.getByRole('button', { name: 'Edit tracker' }));
    await userEvent.clear(screen.getByLabelText('Tracker name'));
    await userEvent.type(screen.getByLabelText('Tracker name'), 'Marathon build');
    await userEvent.clear(screen.getByLabelText('Aiming for'));
    await userEvent.type(screen.getByLabelText('Aiming for'), '50');
    await userEvent.click(screen.getByRole('button', { name: 'Save tracker' }));

    expect(mockUpdateTracker).toHaveBeenCalledWith({
      name: 'Marathon build',
      fields: [
        {
          id: 10,
          name: 'Distance',
          unit: 'km',
          progress: { kind: 'latest', start: 0, target: 50 },
        },
      ],
    });
  });

  it('shows an error and sends no update when the target equals the start', async () => {
    const run: Tracker = {
      ...hips,
      fields: [
        {
          id: 10,
          trackerId: 7,
          name: 'Distance',
          kind: 'number',
          unit: 'km',
          position: 0,
          progress: { kind: 'latest', start: 0, target: 42 },
        },
      ],
      readings: [],
    };
    render(<TrackerSection goal={goal('active')} tracker={run} localDate="2027-03-15" />);

    await userEvent.click(screen.getByRole('button', { name: 'Edit tracker' }));
    await userEvent.clear(screen.getByLabelText('Aiming for'));
    await userEvent.type(screen.getByLabelText('Aiming for'), '0');
    await userEvent.click(screen.getByRole('button', { name: 'Save tracker' }));

    expect(await screen.findByText('The target must differ from the start.')).toBeInTheDocument();
    expect(mockUpdateTracker).not.toHaveBeenCalled();
  });
});
