import { describe, expect, it } from 'vitest';
import { toDegrees, toRadians } from '../angles';
import { fovMetrics } from './fov-metrics';
import { rectilinear } from './rectilinear';

const cases = [30, 90, 120, 170].flatMap((fov) =>
  [16 / 9, 1, 9 / 16].map((aspect) => ({ fov, aspect })),
);

describe('fovMetrics with the rectilinear projection', () => {
  it.each(cases)('matches the closed forms at $fov° and aspect $aspect', ({ fov, aspect }) => {
    const tanHalf = Math.tan(toRadians(fov) / 2);
    const metrics = fovMetrics(rectilinear, fov, aspect);

    expect(metrics.verticalFov).toBeCloseTo(toDegrees(2 * Math.atan(tanHalf / aspect)), 6);
    expect(metrics.diagonalFov).toBeCloseTo(
      toDegrees(2 * Math.atan(tanHalf * Math.hypot(1, 1 / aspect))),
      6,
    );
    expect(metrics.edgeStretch / (1 + tanHalf ** 2)).toBeCloseTo(1, 6);
  });

  it('stretches the side edge four times at 120°', () => {
    expect(fovMetrics(rectilinear, 120, 16 / 9).edgeStretch).toBeCloseTo(4, 4);
  });
});
