import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TrackerCountInput } from './TrackerCountInput.tsx';

// The workout module counts reps by a tap on its own button, so the count must show whatever
// value its owner passes in rather than keeping a copy of its own.
describe('TrackerCountInput', () => {
  it('shows the value it is given, including one that changes from outside', () => {
    const view = render(<TrackerCountInput aria-label="Pull-ups" value={3} onChange={vi.fn()} />);
    expect(screen.getByRole('group', { name: 'Pull-ups' })).toHaveTextContent('3');

    view.rerender(<TrackerCountInput aria-label="Pull-ups" value={4} onChange={vi.fn()} />);
    expect(screen.getByRole('group', { name: 'Pull-ups' })).toHaveTextContent('4');
  });

  it('steps by one and cannot go below zero', async () => {
    const onChange = vi.fn();
    render(<TrackerCountInput aria-label="Pull-ups" value={0} onChange={onChange} />);

    expect(screen.getByRole('button', { name: 'Pull-ups, one less' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Pull-ups, one more' }));
    expect(onChange).toHaveBeenCalledWith(1);
  });
});
