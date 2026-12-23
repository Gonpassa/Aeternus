import { sanitizeGoalInput, sanitizeGoalUpdate, sanitizeTrackers } from './sanitize';

describe('sanitizeGoalInput', () => {
  it('collapses one-line fields, keeps the why line breaks and nulls blank optionals', () => {
    const result = sanitizeGoalInput({
      title: '  Run   a\nmarathon ',
      why: '  Line one\nLine two  ',
      targetName: '   ',
      quote: '  Keep showing up.\n  Every day.  ',
    });
    expect(result).toEqual(
      expect.objectContaining({
        title: 'Run a marathon',
        why: 'Line one\nLine two',
        targetName: null,
        quote: 'Keep showing up.\n  Every day.',
        year: null,
      }),
    );
  });

  it('leaves angle brackets as the person typed them', () => {
    expect(sanitizeGoalInput({ title: 'Ship <b>v2</b>' }).title).toBe('Ship <b>v2</b>');
  });
});

describe('sanitizeGoalUpdate', () => {
  it('leaves out a field the request did not send, and keeps an explicit null', () => {
    expect(sanitizeGoalUpdate({ why: null })).toEqual({ why: null });
  });
});

describe('sanitizeTrackers', () => {
  it('collapses names and keeps a unit only on number and pair fields', () => {
    expect(
      sanitizeTrackers([
        {
          name: '  Hip   rotation ',
          fields: [
            { name: ' Internal ', kind: 'pair', unit: ' ° ' },
            { name: 'Attempts', kind: 'count', unit: 'reps' },
            { name: 'Hold', kind: 'duration', unit: 's' },
          ],
        },
      ]),
    ).toEqual([
      {
        name: 'Hip rotation',
        fields: [
          { name: 'Internal', kind: 'pair', unit: '°', progress: null },
          { name: 'Attempts', kind: 'count', unit: null, progress: null },
          { name: 'Hold', kind: 'duration', unit: null, progress: null },
        ],
      },
    ]);
  });
});
