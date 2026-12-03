import { describe, expect, it } from 'vitest';
import { fitWithin } from './panorama-loader';

describe('fitWithin', () => {
  it('shrinks the longer side to the limit and keeps the shape', () => {
    expect(fitWithin({ width: 16384, height: 8192 }, 8192)).toEqual({ width: 8192, height: 4096 });
    expect(fitWithin({ width: 3000, height: 6000 }, 4096)).toEqual({ width: 2048, height: 4096 });
  });

  it('never enlarges a small image', () => {
    expect(fitWithin({ width: 2000, height: 1000 }, 8192)).toEqual({ width: 2000, height: 1000 });
  });
});
