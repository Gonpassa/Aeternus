import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Checkbox } from './Checkbox.tsx';

describe('Checkbox', () => {
  it('reports the new state when its label is clicked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Checkbox checked={false} onChange={onChange}>
        Run a 10k
      </Checkbox>,
    );

    await user.click(screen.getByText('Run a 10k'));

    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('reports the new state when the box itself is clicked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Checkbox checked onChange={onChange}>
        Run a 10k
      </Checkbox>,
    );

    await user.click(screen.getByRole('checkbox', { name: 'Run a 10k' }));

    expect(onChange).toHaveBeenCalledWith(false);
  });

  it('does not report a change while disabled', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Checkbox checked={false} disabled onChange={onChange}>
        Run a 10k
      </Checkbox>,
    );

    await user.click(screen.getByText('Run a 10k'));

    expect(onChange).not.toHaveBeenCalled();
  });
});
