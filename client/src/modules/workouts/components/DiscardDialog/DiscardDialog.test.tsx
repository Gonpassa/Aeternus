import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DiscardDialog } from './DiscardDialog.tsx';

const dialog = (loading: boolean, onClose: () => void) => (
  <DiscardDialog
    title="Discard this workout?"
    message="Every set you logged in it is deleted."
    confirmLabel="Discard workout"
    loading={loading}
    failed={false}
    onConfirm={vi.fn()}
    onClose={onClose}
  />
);

// The dialog listens for Escape one animation frame after it opens.
const nextFrame = () =>
  act(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => resolve());
      }),
  );

// Intent: a discard already confirmed is not cancelled halfway, because closing the dialog
// drops the step that leaves the workout once the delete goes through.
describe('DiscardDialog', () => {
  it('closes on Keep it when no delete is running', async () => {
    const onClose = vi.fn();
    render(dialog(false, onClose));
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape when no delete is running', async () => {
    const onClose = vi.fn();
    render(dialog(false, onClose));
    await screen.findByRole('alertdialog');
    await nextFrame();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('ignores Keep it and Escape while the delete runs', async () => {
    const onClose = vi.fn();
    const { rerender } = render(dialog(true, onClose));
    await screen.findByRole('alertdialog');
    await nextFrame();
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    await userEvent.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();

    // Once the delete ends, the same key closes it: the dialog was listening all along.
    rerender(dialog(false, onClose));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });
});
