import { NotesFileError, prepareNotesFile } from './notesFile';
import { NOTE_SECTION_MAX } from './validation';

// Source: the notes-import plan, "refuses the whole file on the first bad entry or a title
// already among the user's Sources (case-insensitive)".
const note = {
  body: 'Primitive man, like us, is adapted to his environment.',
  section: 'Essay 4',
};
const file = (overrides: Record<string, unknown> = {}) => ({
  sources: [
    { title: 'Modern Man', kind: 'book', author: 'Carl Jung', notes: [note], ...overrides },
  ],
});

describe('prepareNotesFile', () => {
  it('keeps a note body word for word and files the Locator as written', () => {
    const [source] = prepareNotesFile(
      file({
        notes: [
          {
            body: '  Easily verifiable, and confirmed through experiments.  ',
            section: 'Essay 4 / Complexes',
            position: 'Chapter 1',
            openQuestion: true,
          },
        ],
      }),
      [],
    );
    expect(source?.notes).toEqual([
      {
        body: 'Easily verifiable, and confirmed through experiments.',
        section: 'Essay 4 / Complexes',
        position: 'Chapter 1',
        excerpt: null,
        openQuestion: true,
      },
    ]);
  });

  it('accepts a Source with no notes and no author', () => {
    const [source] = prepareNotesFile({ sources: [{ title: 'Varieties', kind: 'book' }] }, []);
    expect(source).toEqual({
      title: 'Varieties',
      kind: 'book',
      author: null,
      url: null,
      notes: [],
    });
  });

  it('refuses a title already among the Sources in any case, naming it', () => {
    expect(() => prepareNotesFile(file(), ['MODERN man'])).toThrow(
      new NotesFileError('Source 1: "Modern Man" is already among your Sources.'),
    );
  });

  it('refuses the same title twice inside the file', () => {
    const twice = { sources: [...file().sources, ...file().sources] };
    expect(() => prepareNotesFile(twice, [])).toThrow(/Source 2: "Modern Man" is already/);
  });

  it('refuses at the first bad note, naming its place and not its text', () => {
    const bad = file({ notes: [note, { ...note, body: '   ' }, { ...note, section: undefined }] });
    expect(() => prepareNotesFile(bad, [])).toThrow(
      new NotesFileError('Source 1, note 2: A note needs a few words of your own.'),
    );
  });

  it('refuses a Locator past the section limit and a note with no Locator', () => {
    const long = file({ notes: [{ ...note, section: 'x'.repeat(NOTE_SECTION_MAX + 1) }] });
    expect(() => prepareNotesFile(long, [])).toThrow(/Source 1, note 1: A section is at most/);
    const none = file({ notes: [{ body: note.body }] });
    expect(() => prepareNotesFile(none, [])).toThrow(/needs a section or a position/);
  });

  it('refuses a Source with an unknown kind and a file with no sources list', () => {
    expect(() => prepareNotesFile(file({ kind: 'poem' }), [])).toThrow(/Source 1: A Source is a/);
    expect(() => prepareNotesFile({}, [])).toThrow('The file needs a "sources" list.');
  });
});
