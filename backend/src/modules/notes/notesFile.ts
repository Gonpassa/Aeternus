import { validateLiteratureNoteInput, validateSourceInput } from './validation';
import { sanitizeLiteratureNoteInput, sanitizeSourceInput } from './sanitize';

export interface PreparedNote {
  body: string;
  section: string | null;
  position: string | null;
  excerpt: string | null;
  openQuestion: boolean;
}

export interface PreparedSource {
  title: string;
  kind: string;
  author: string | null;
  url: string | null;
  notes: PreparedNote[];
}

export class NotesFileError extends Error {}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// A Source's identity for the "already in Read" rule: the same title in any case is the same
// Source, as the user would read it in the catalog.
const titleKey = (title: string): string => title.trim().replace(/\s+/g, ' ').toLowerCase();

// Checks a whole notes file before anything is written, with the rules the routes hold a
// single Source and a single Literature note to, and returns what to store. The first problem
// refuses the file: a half-loaded file would leave the user unable to tell what is in Read.
// Messages name a position in the file, never note text, so output stays free of content.
export const prepareNotesFile = (
  input: unknown,
  existingTitles: readonly string[],
): PreparedSource[] => {
  if (!isRecord(input) || !Array.isArray(input.sources)) {
    throw new NotesFileError('The file needs a "sources" list.');
  }
  const taken = new Set(existingTitles.map(titleKey));
  const prepared: PreparedSource[] = [];

  input.sources.forEach((raw: unknown, sourceIndex) => {
    const where = `Source ${sourceIndex + 1}`;
    if (!isRecord(raw)) throw new NotesFileError(`${where} is not an object.`);
    const sourceCheck = validateSourceInput(raw);
    if (!sourceCheck.valid) throw new NotesFileError(`${where}: ${sourceCheck.error}`);
    const source = sanitizeSourceInput({
      title: raw.title as string,
      kind: raw.kind as never,
      author: raw.author,
      url: raw.url,
    });
    if (taken.has(titleKey(source.title))) {
      throw new NotesFileError(`${where}: "${source.title}" is already among your Sources.`);
    }
    taken.add(titleKey(source.title));

    const rawNotes = raw.notes ?? [];
    if (!Array.isArray(rawNotes)) throw new NotesFileError(`${where}: notes must be a list.`);
    const notes = rawNotes.map((rawNote: unknown, noteIndex) => {
      const noteWhere = `${where}, note ${noteIndex + 1}`;
      if (!isRecord(rawNote)) throw new NotesFileError(`${noteWhere} is not an object.`);
      const noteCheck = validateLiteratureNoteInput(rawNote);
      if (!noteCheck.valid) throw new NotesFileError(`${noteWhere}: ${noteCheck.error}`);
      return sanitizeLiteratureNoteInput({
        body: rawNote.body as string,
        section: rawNote.section,
        position: rawNote.position,
        excerpt: rawNote.excerpt,
        openQuestion: rawNote.openQuestion,
      });
    });
    prepared.push({ ...source, notes });
  });

  return prepared;
};
