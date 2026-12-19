import { formatPosition } from '../../../utils/noteLabel.ts';

// The card's anatomy keeps the section on the chip and the position at the header's far end. A
// note with no section would leave the chip blank, so the position moves up to it and the
// far end is left empty - the card says where it came from exactly once either way.
export const cardLocator = (note: {
  section: string | null;
  position: string | null;
}): { tab: string; catalogNumber: string } => {
  const position =
    note.position === null || note.position === '' ? '' : formatPosition(note.position);
  if (note.section === null || note.section === '') {
    return { tab: position, catalogNumber: '' };
  }
  return { tab: note.section, catalogNumber: position };
};
