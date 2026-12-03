import { toDegrees, toRadians } from '../angles';
import type { Projection, Vec3 } from './projection';

export interface FovMetrics {
  /** Degrees. */
  readonly verticalFov: number;
  /** Degrees, corner to corner. */
  readonly diagonalFov: number;
  /** Horizontal pixels per degree at the side edge, over the same at the centre. */
  readonly edgeStretch: number;
}

const offAxisAngle = ([x, y, z]: Vec3): number => Math.atan2(Math.hypot(x, y), z);

const DERIVATIVE_STEP = 1e-4;

/** Readouts derived from any projection's `unproject`, so a new projection gets them for free. */
export function fovMetrics(
  projection: Projection,
  horizontalFov: number,
  aspect: number,
): FovMetrics {
  const halfFov = toRadians(horizontalFov) / 2;
  const top = 1 / aspect;
  const rayAt = (x: number, y: number): Vec3 => projection.unproject([x, y], halfFov);
  const horizontalAngle = (x: number): number => {
    const [rayX, , rayZ] = rayAt(x, 0);
    return Math.atan2(rayX, rayZ);
  };
  const degreesPerUnit = (x: number): number =>
    (horizontalAngle(x + DERIVATIVE_STEP) - horizontalAngle(x - DERIVATIVE_STEP)) /
    (2 * DERIVATIVE_STEP);

  return {
    verticalFov: toDegrees(2 * offAxisAngle(rayAt(0, top))),
    diagonalFov: toDegrees(2 * offAxisAngle(rayAt(1, top))),
    edgeStretch: degreesPerUnit(0) / degreesPerUnit(1),
  };
}
