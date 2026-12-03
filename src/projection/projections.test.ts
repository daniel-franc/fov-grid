import { describe, expect, it } from 'vitest';
import { projectionById, projections } from './projections';

describe('projections', () => {
  it('finds every projection by its id', () => {
    for (const projection of projections) expect(projectionById(projection.id)).toBe(projection);
  });

  it('gives each projection a usable FOV range', () => {
    for (const { fovLimits } of projections) {
      expect(fovLimits.min).toBeGreaterThan(0);
      expect(fovLimits.max).toBeGreaterThan(fovLimits.min);
    }
  });
});
