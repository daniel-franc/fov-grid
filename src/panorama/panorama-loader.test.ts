import { describe, expect, it } from 'vitest';
import { fileSizeProblem, fitWithin, panoramaWarning } from './panorama-loader';

describe('fitWithin', () => {
  it('shrinks the longer side to the limit and keeps the shape', () => {
    expect(fitWithin({ width: 16384, height: 8192 }, 8192)).toEqual({ width: 8192, height: 4096 });
    expect(fitWithin({ width: 3000, height: 6000 }, 4096)).toEqual({ width: 2048, height: 4096 });
  });

  it('never enlarges a small image', () => {
    expect(fitWithin({ width: 2000, height: 1000 }, 8192)).toEqual({ width: 2000, height: 1000 });
  });
});

describe('fileSizeProblem', () => {
  it('accepts a file up to 50 MB', () => {
    expect(fileSizeProblem({ name: 'hall.jpg', size: 50 * 1024 ** 2 })).toBeUndefined();
  });

  it('refuses a larger file, naming it', () => {
    expect(fileSizeProblem({ name: 'hall.jpg', size: 50 * 1024 ** 2 + 1 })).toBe(
      '"hall.jpg" is larger than 50 MB, the largest panorama this page opens.',
    );
  });
});

describe('panoramaWarning', () => {
  it.each([
    [4096, 2048],
    [4000, 1961],
    [4000, 2040],
  ])('accepts %i × %i as equirectangular', (width, height) => {
    expect(panoramaWarning({ width, height })).toBeUndefined();
  });

  it.each([
    [4000, 3000],
    [4000, 1900],
  ])('warns about %i × %i', (width, height) => {
    expect(panoramaWarning({ width, height })).toMatch(/not 2:1/);
  });
});
