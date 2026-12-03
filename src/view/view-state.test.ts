import { describe, expect, it } from 'vitest';
import { constrainView, initialView } from './view-state';

const constrained = (patch: Partial<typeof initialView>) =>
  constrainView({ ...initialView, ...patch });

describe('constrainView', () => {
  it('keeps the FOV within the projection limits', () => {
    const { min, max } = initialView.projection.fovLimits;
    expect(constrained({ fov: min - 5 }).fov).toBe(min);
    expect(constrained({ fov: max + 5 }).fov).toBe(max);
  });

  it('keeps the pitch between straight down and straight up', () => {
    expect(constrained({ pitch: 120 }).pitch).toBe(90);
    expect(constrained({ pitch: -120 }).pitch).toBe(-90);
  });

  it.each([
    [190, -170],
    [-190, 170],
    [180, -180],
    [720 + 45, 45],
  ])('wraps a yaw of %i° to %i°', (yaw, expected) => {
    expect(constrained({ yaw }).yaw).toBe(expected);
  });

  it('leaves a valid view as it is', () => {
    const view = { ...initialView, fov: 60, yaw: -30, pitch: 15 };
    expect(constrainView(view)).toEqual(view);
  });
});
