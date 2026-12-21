import { sanitizeGoalInput, sanitizeGoalUpdate } from './sanitize';

describe('sanitizeGoalInput', () => {
  it('collapses one-line fields, keeps the why line breaks and nulls blank optionals', () => {
    const result = sanitizeGoalInput({
      title: '  Run   a\nmarathon ',
      why: '  Line one\nLine two  ',
      targetName: '   ',
      planIf: ' it  rains ',
      planThen: ' use the treadmill ',
    });
    expect(result).toEqual(
      expect.objectContaining({
        title: 'Run a marathon',
        why: 'Line one\nLine two',
        targetName: null,
        planIf: 'it rains',
        planThen: 'use the treadmill',
        year: null,
        measure: null,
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
