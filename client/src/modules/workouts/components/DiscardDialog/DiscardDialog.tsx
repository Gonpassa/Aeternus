import { Dialog } from '../../../../atoms/Dialog/Dialog.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';

// Deleting a workout deletes its logged sets, so it asks a second time, as the plan page does.
export function DiscardDialog({
  title,
  message,
  confirmLabel,
  loading,
  failed,
  onConfirm,
  onClose,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  loading: boolean;
  failed: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      open
      onClose={onClose}
      role="alertdialog"
      variant="small"
      header={{ title }}
      footer={{
        secondary: { label: 'Keep it', variant: 'ghost', onClick: onClose },
        primary: { label: confirmLabel, loading, onClick: onConfirm },
      }}
    >
      <Stack direction="column" gap="2">
        <Text>{message}</Text>
        {failed && (
          <Text variant="muted">
            It could not be discarded. Check your signal and try again; the workout is kept until it
            goes through.
          </Text>
        )}
      </Stack>
    </Dialog>
  );
}
