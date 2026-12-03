import { describe, expect, it } from 'vitest';
import { toRadians } from '../angles';
import type { Vec3 } from './projection';
import { rectilinear } from './rectilinear';

const horizontalAngle = ([x, , z]: Vec3): number => Math.atan2(x, z);
const determinant = ([a, b, c]: readonly [Vec3, Vec3, Vec3]): number =>
  a[0] * (b[1] * c[2] - b[2] * c[1]) -
  a[1] * (b[0] * c[2] - b[2] * c[0]) +
  a[2] * (b[0] * c[1] - b[1] * c[0]);

describe('rectilinear', () => {
  it.each([20, 90, 160])('puts the side edge at half the horizontal FOV of %i°', (fov) => {
    const halfFov = toRadians(fov) / 2;
    expect(horizontalAngle(rectilinear.unproject([1, 0], halfFov))).toBeCloseTo(halfFov, 12);
    expect(horizontalAngle(rectilinear.unproject([-1, 0], halfFov))).toBeCloseTo(-halfFov, 12);
  });

  it('looks straight ahead at the centre', () => {
    const [x, y, z] = rectilinear.unproject([0, 0], toRadians(45));
    expect([x, y]).toEqual([0, 0]);
    expect(z).toBeGreaterThan(0);
  });

  it('keeps straight lines straight: rays through collinear points share a plane', () => {
    const ray = (x: number, y: number): Vec3 => rectilinear.unproject([x, y], toRadians(60));
    // The three points lie on y = 0.5x + 0.05.
    expect(determinant([ray(-0.9, -0.4), ray(0.1, 0.1), ray(0.8, 0.45)])).toBeCloseTo(0, 12);
  });
});
