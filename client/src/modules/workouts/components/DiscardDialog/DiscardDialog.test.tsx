import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DiscardDialog } from './DiscardDialog.tsx';

const renderDialog = (loading: boolean, onClose: () => void) =>
  render(
    <DiscardDialog
      title="Discard this workout?"
      message="Every set you logged in it is deleted."
      confirmLabel="Discard workout"
      loading={loading}
      failed={false}
      onConfirm={vi.fn()}
      onClose={onClose}
    />,
  );

// Intent: a discard already confirmed is not cancelled halfway, because closing the dialog
// drops the step that leaves the workout once the delete goes through.
describe('DiscardDialog', () => {
  it('closes on Keep it when no delete is running', async () => {
    const onClose = vi.fn();
    renderDialog(false, onClose);
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape when no delete is running', async () => {
    const onClose = vi.fn();
    renderDialog(false, onClose);
    await screen.findByRole('alertdialog');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('ignores Keep it and Escape while the delete runs', async () => {
    const onClose = vi.fn();
    renderDialog(true, onClose);
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    await userEvent.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();
  });
});
