import { describe, expect, it } from 'vitest';
import { toRadians } from '../angles';
import { cameraRotation } from './camera';

type Vec3 = [number, number, number];

const rotate = (m: ReturnType<typeof cameraRotation>, [x, y, z]: Vec3): Vec3 => {
  const [m0, m1, m2, m3, m4, m5, m6, m7, m8] = m;
  return [m0 * x + m3 * y + m6 * z, m1 * x + m4 * y + m7 * z, m2 * x + m5 * y + m8 * z];
};
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const expectVector = (actual: Vec3, expected: Vec3) => {
  for (const [i, value] of actual.entries()) expect(value).toBeCloseTo(expected[i] ?? NaN, 12);
};

describe('cameraRotation', () => {
  it('turns forward to the right with a positive yaw', () => {
    expectVector(rotate(cameraRotation(90, 0), [0, 0, 1]), [1, 0, 0]);
  });

  it('turns forward up with a positive pitch', () => {
    expectVector(rotate(cameraRotation(0, 90), [0, 0, 1]), [0, 1, 0]);
  });

  it('points forward at the given yaw and pitch', () => {
    const [yaw, pitch] = [-40, 25];
    const [x, y, z] = rotate(cameraRotation(yaw, pitch), [0, 0, 1]);
    expect(Math.atan2(x, z)).toBeCloseTo(toRadians(yaw), 12);
    expect(Math.asin(y)).toBeCloseTo(toRadians(pitch), 12);
  });

  it('keeps right horizontal, so the horizon stays level', () => {
    expect(rotate(cameraRotation(70, -35), [1, 0, 0])[1]).toBeCloseTo(0, 12);
  });

  it('is a rotation: it keeps lengths and angles', () => {
    const m = cameraRotation(123, -56);
    const axes: Vec3[] = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    const images = axes.map((axis) => rotate(m, axis));
    for (const [i, a] of images.entries()) {
      for (const [j, b] of images.entries()) expect(dot(a, b)).toBeCloseTo(i === j ? 1 : 0, 12);
    }
  });
});
