import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TrackerCountInput } from './TrackerCountInput.tsx';

function Owned({ onChange }: { onChange: (value: number | null) => void }) {
  const [value, setValue] = useState<number | null>(null);
  return (
    <TrackerCountInput
      aria-label="Books"
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

// The workout module counts reps by a tap on its own button, so the count must show whatever
// value its owner passes in rather than keeping a copy of its own.
describe('TrackerCountInput', () => {
  it('shows the value it is given, including one that changes from outside', () => {
    const view = render(<TrackerCountInput aria-label="Pull-ups" value={3} onChange={vi.fn()} />);
    expect(screen.getByRole('textbox', { name: 'Pull-ups, count' })).toHaveValue('3');

    view.rerender(<TrackerCountInput aria-label="Pull-ups" value={4} onChange={vi.fn()} />);
    expect(screen.getByRole('textbox', { name: 'Pull-ups, count' })).toHaveValue('4');
  });

  it('steps by one and cannot go below zero', async () => {
    const onChange = vi.fn();
    render(<TrackerCountInput aria-label="Pull-ups" value={0} onChange={onChange} />);

    expect(screen.getByRole('button', { name: 'Pull-ups, one less' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Pull-ups, one more' }));
    expect(onChange).toHaveBeenCalledWith(1);
  });

  // Review of the trackers change: a target of 24 took 24 taps, and an empty count showed 0.
  it('takes a typed number and reads an empty box as no value', async () => {
    const onChange = vi.fn();
    render(<Owned onChange={onChange} />);
    const box = screen.getByRole('textbox', { name: 'Books, count' });
    expect(box).toHaveValue('');

    await userEvent.type(box, '24');
    expect(onChange).toHaveBeenLastCalledWith(24);

    await userEvent.clear(box);
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});
