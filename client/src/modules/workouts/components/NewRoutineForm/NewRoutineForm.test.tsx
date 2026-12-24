import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NewRoutineForm } from './NewRoutineForm.tsx';

const create = vi.hoisted(() => vi.fn());
vi.mock('../../api/workoutHooks.ts', () => ({
  useCreateRoutine: () => ({ mutateAsync: create, isPending: false }),
}));

beforeEach(() => create.mockReset().mockResolvedValue(undefined));

// New routine closes the list and joins as the last turn, which the server decides: the form
// only sends the trimmed name.
describe('NewRoutineForm', () => {
  it('sends the trimmed name and closes', async () => {
    render(<NewRoutineForm />);
    await userEvent.click(screen.getByRole('button', { name: 'New routine' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'New routine name' }), '  Arms  ');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(create).toHaveBeenCalledWith('Arms');
    expect(screen.getByRole('button', { name: 'New routine' })).toBeInTheDocument();
  });

  it('closes on Cancel without sending', async () => {
    render(<NewRoutineForm />);
    await userEvent.click(screen.getByRole('button', { name: 'New routine' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(create).not.toHaveBeenCalled();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});
