import { describe, expect, it } from 'vitest';
import { fitWithin } from './shrinkPhoto.ts';

// AETE-32 plan: photos shrink to about 2,000 px on the long side before upload.
describe('fitWithin', () => {
  it('shrinks a landscape phone photo so its long side is 2000', () => {
    expect(fitWithin(4032, 3024)).toEqual({ width: 2000, height: 1500 });
  });

  it('shrinks a portrait photo by its height', () => {
    expect(fitWithin(3024, 4032)).toEqual({ width: 1500, height: 2000 });
  });

  it('never enlarges a photo that is already small', () => {
    expect(fitWithin(1280, 720)).toEqual({ width: 1280, height: 720 });
  });
});
