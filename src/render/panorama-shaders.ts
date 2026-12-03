import type { Projection } from '../projection/projection';

/** One triangle that covers the screen, with no vertex buffer: (-1, -1), (3, -1), (-1, 3). */
export const vertexSource = /* glsl */ `#version 300 es
out vec2 vClip;

void main() {
  vClip = vec2(float((gl_VertexID & 1) << 2) - 1.0, float((gl_VertexID & 2) << 1) - 1.0);
  gl_Position = vec4(vClip, 0.0, 1.0);
}`;

/** Samples the panorama through the projection's `unproject`, then draws the camera-locked grid. */
export const fragmentSource = (projection: Projection): string => /* glsl */ `#version 300 es
precision highp float;

uniform sampler2D uPanorama;
uniform mat3 uRotation;
uniform float uHalfFov;
uniform float uAspect;
uniform float uGridStep;
uniform float uGridOpacity;
uniform float uPixelRatio;

in vec2 vClip;
out vec4 outColor;

const float PI = 3.141592653589793;
const vec3 LINE_COLOR = vec3(0.96, 0.95, 0.91);
const vec3 AXIS_COLOR = vec3(0.82, 0.19, 0.17); // the ring's index red, #d2302c
const vec3 HALO_COLOR = vec3(0.0);

${projection.glsl}

// u and fract(u + 0.5) have the same derivative except across the seam at ±180°, where one jumps.
float seamless(float a, float b) {
  return abs(a) < abs(b) ? a : b;
}

vec3 samplePanorama(vec3 direction) {
  float lon = atan(direction.x, direction.z);
  float lat = asin(clamp(direction.y, -1.0, 1.0));
  vec2 uv = vec2(lon / (2.0 * PI) + 0.5, 0.5 - lat / PI);
  float shiftedU = fract(uv.x + 0.5);
  // Rows are stretched sideways by 1 / cos(lat); undoing it keeps the poles sharp and seamless.
  float rowScale = cos(lat);
  vec2 dx = vec2(seamless(dFdx(uv.x), dFdx(shiftedU)) * rowScale, dFdx(uv.y));
  vec2 dy = vec2(seamless(dFdy(uv.x), dFdy(shiftedU)) * rowScale, dFdy(uv.y));
  return textureGrad(uPanorama, uv, dx, dy).rgb;
}

// Device pixels from here to the nearest line where angle is a multiple of step.
float pixelsToLine(float angle, float step) {
  float distance = abs(fract(angle / step + 0.5) - 0.5) * step;
  return distance / max(fwidth(angle), 1e-6);
}

float coverage(float pixels, float halfWidth) {
  return 1.0 - smoothstep(halfWidth - 0.5, halfWidth + 0.5, pixels);
}

void main() {
  vec3 ray = normalize(unproject(vec2(vClip.x, vClip.y / uAspect), uHalfFov));
  vec3 color = samplePanorama(uRotation * ray);

  float lon = atan(ray.x, ray.z);
  float lat = asin(ray.y);
  float toLine = min(pixelsToLine(lon, uGridStep), pixelsToLine(lat, uGridStep));
  float toAxis = min(abs(lon) / max(fwidth(lon), 1e-6), abs(lat) / max(fwidth(lat), 1e-6));

  color = mix(color, HALO_COLOR, 0.5 * uGridOpacity * coverage(toLine, 1.6 * uPixelRatio));
  color = mix(color, LINE_COLOR, uGridOpacity * coverage(toLine, 0.55 * uPixelRatio));
  color = mix(color, AXIS_COLOR, uGridOpacity * coverage(toAxis, 0.8 * uPixelRatio));
  outColor = vec4(color, 1.0);
}`;
