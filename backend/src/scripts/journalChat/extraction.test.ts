import { agreement, moodIsConsistent, parseExtraction, pickSample } from './extraction';
import { JournalEntry } from './snapshot';

const extraction = (primary: string, specific: string): string =>
  JSON.stringify({ mood: { primary, specific }, themes: [], people: [], events: [] });

// Source: the first local timing run paired "relieved" with happy, which MOOD_TAXONOMY files under calm.
describe('moodIsConsistent', () => {
  it('rejects a specific emotion filed under another primary mood', () => {
    expect(moodIsConsistent(parseExtraction(extraction('happy', 'relieved')))).toBe(false);
  });

  it('accepts a specific emotion from the primary mood', () => {
    expect(moodIsConsistent(parseExtraction(extraction('calm', 'relieved')))).toBe(true);
  });
});

describe('parseExtraction', () => {
  it('rejects a primary mood outside the taxonomy', () => {
    expect(() => parseExtraction(extraction('joyful', 'content'))).toThrow('unknown mood');
  });
});

describe('agreement', () => {
  it('counts right marks per field and leaves skipped fields out', () => {
    const result = agreement([
      { mood: true, themes: false, people: true },
      { mood: true, themes: true, events: false },
      { mood: false },
    ]);
    expect(result).toEqual({
      mood: { right: 2, marked: 3 },
      themes: { right: 1, marked: 2 },
      people: { right: 1, marked: 1 },
      events: { right: 0, marked: 1 },
    });
  });
});

describe('pickSample', () => {
  const entries: JournalEntry[] = Array.from({ length: 100 }, (_, i) => ({
    date: `d${i}`,
    title: '',
    mood: 'calm',
    emotion: null,
    text: '',
  }));

  it('spreads the sample evenly over the journal', () => {
    expect(pickSample(entries, 4).map((e) => e.date)).toEqual(['d0', 'd25', 'd50', 'd75']);
  });

  it('returns everything when the journal is smaller than the sample', () => {
    expect(pickSample(entries.slice(0, 3), 25)).toHaveLength(3);
  });
});
