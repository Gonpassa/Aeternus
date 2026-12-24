import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Stepper } from './Stepper.tsx';

// The exercise form's sets and weight: buttons step, the field takes typing.
describe('Stepper', () => {
  it('steps with the buttons', async () => {
    const onChange = vi.fn();
    render(<Stepper aria-label="Sets" value={5} min={1} max={10} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'More Sets' }));
    await userEvent.click(screen.getByRole('button', { name: 'Fewer Sets' }));
    expect(onChange.mock.calls).toEqual([[6], [4]]);
  });

  it('commits a typed weight on Enter and an empty one as null', async () => {
    const onChange = vi.fn();
    render(
      <Stepper
        aria-label="Weight"
        value={200}
        min={0}
        step={5}
        allowEmpty
        decimal
        onChange={onChange}
      />,
    );
    const field = screen.getByRole('textbox', { name: 'Weight' });
    await userEvent.clear(field);
    await userEvent.type(field, '47.5{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(47.5);
    await userEvent.clear(field);
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('puts back the last value when the text is not a number', async () => {
    const onChange = vi.fn();
    render(<Stepper aria-label="Sets" value={3} onChange={onChange} />);
    const field = screen.getByRole('textbox', { name: 'Sets' });
    await userEvent.clear(field);
    await userEvent.type(field, 'abc');
    await userEvent.tab();
    expect(onChange).not.toHaveBeenCalled();
    expect(field).toHaveValue('3');
  });

  it('rounds a typed fraction of sets and empties a weight stepped down to zero', async () => {
    const sets = vi.fn();
    const { unmount } = render(<Stepper aria-label="Sets" value={3} onChange={sets} />);
    const field = screen.getByRole('textbox', { name: 'Sets' });
    await userEvent.clear(field);
    await userEvent.type(field, '3.5{Enter}');
    expect(sets).toHaveBeenLastCalledWith(4);
    unmount();

    const weight = vi.fn();
    render(
      <Stepper
        aria-label="Weight"
        value={5}
        min={0}
        step={5}
        allowEmpty
        decimal
        onChange={weight}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Fewer Weight' }));
    expect(weight).toHaveBeenCalledWith(null);
  });
});
