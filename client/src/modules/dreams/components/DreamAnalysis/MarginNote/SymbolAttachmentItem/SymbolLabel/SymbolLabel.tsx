import { X } from 'lucide-react';
import { IconButton } from '../../../../../../../atoms/IconButton/IconButton.tsx';
import { Stack } from '../../../../../../../atoms/Stack/Stack.tsx';
import { Chip } from '../../../../../../../atoms/Chip/Chip.tsx';

export interface SymbolLabelProps {
  name: string;
  // The remove affordance only exists while the symbol's anchor is the active one - a
  // resting margin note stays a quiet specimen label with no controls.
  showRemove: boolean;
  onRemove: () => void;
}

// A Symbol is a taxonomy term, not an action: an ink-blue chip, with no hover state and no
// leading glyph so it cannot read as a button.
export function SymbolLabel({ name, showRemove, onRemove }: SymbolLabelProps) {
  return (
    <Stack direction="row" align="baseline" gap="2">
      <Chip tone="inkBlue">{name}</Chip>
      {showRemove && (
        <IconButton
          type="button"
          icon={X}
          size="xs"
          variant="ghost"
          color="rust"
          aria-label={`Remove symbol ${name}`}
          onClick={onRemove}
        />
      )}
    </Stack>
  );
}
