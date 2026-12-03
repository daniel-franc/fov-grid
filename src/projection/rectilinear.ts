import type { Projection } from './projection';

/** The pinhole camera: straight lines stay straight, and the image plane sits at z = 1. */
export const rectilinear: Projection = {
  id: 'rectilinear',
  label: 'Rectilinear',
  fovLimits: { min: 10, max: 170 },
  unproject: ([x, y], halfFov) => {
    const scale = Math.tan(halfFov);
    return [x * scale, y * scale, 1];
  },
  glsl: /* glsl */ `
vec3 unproject(vec2 point, float halfFov) {
  return vec3(point * tan(halfFov), 1.0);
}`,
};
