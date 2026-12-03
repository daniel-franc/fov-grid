import { toRadians } from '../angles';

type Mat3 = [number, number, number, number, number, number, number, number, number];

/**
 * Rotation from the camera frame to the world, column-major for `uniformMatrix3fv`:
 * pitch about +X, then yaw about +Y, so the camera's forward axis ends at that yaw and pitch.
 */
export function cameraRotation(yaw: number, pitch: number): Mat3 {
  const sinYaw = Math.sin(toRadians(yaw));
  const cosYaw = Math.cos(toRadians(yaw));
  const sinPitch = Math.sin(toRadians(pitch));
  const cosPitch = Math.cos(toRadians(pitch));
  // One column per line: where the camera's right, up and forward axes end in the world.
  // prettier-ignore
  return [
    cosYaw, 0, -sinYaw,
    -sinYaw * sinPitch, cosPitch, -cosYaw * sinPitch,
    sinYaw * cosPitch, sinPitch, cosYaw * cosPitch,
  ];
}
