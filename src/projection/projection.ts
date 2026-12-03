type Vec2 = readonly [x: number, y: number];
export type Vec3 = readonly [x: number, y: number, z: number];

/**
 * Maps the image plane to view directions, in the camera frame: +X right, +Y up, +Z forward.
 * On the image plane, x spans [-1, 1] across the width and y spans [-1/aspect, 1/aspect].
 */
export interface Projection {
  readonly id: string;
  readonly label: string;
  /** Horizontal field of view the projection can show, in degrees. */
  readonly fovLimits: { readonly min: number; readonly max: number };
  /** Ray direction through an image-plane point, not necessarily of unit length. */
  unproject(point: Vec2, halfFov: number): Vec3;
  /** GLSL ES 3.00 twin of `unproject`, declaring `vec3 unproject(vec2 point, float halfFov)`. */
  readonly glsl: string;
}
