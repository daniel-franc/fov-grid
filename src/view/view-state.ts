import type { Projection } from '../projection/projection';
import { projections } from '../projection/projections';

export const GRID_STEPS = [5, 10, 15, 30] as const;
export type GridStep = (typeof GRID_STEPS)[number];

export interface ViewState {
  readonly projection: Projection;
  /** Horizontal field of view, in degrees. */
  readonly fov: number;
  /** Degrees; positive turns right. */
  readonly yaw: number;
  /** Degrees; positive looks up. */
  readonly pitch: number;
  /** Frame width over height, as measured on screen. */
  readonly aspect: number;
  readonly gridStep: GridStep;
  readonly gridVisible: boolean;
}

export const initialView: ViewState = {
  projection: projections[0],
  fov: 90,
  yaw: 0,
  pitch: 0,
  aspect: 16 / 9,
  gridStep: 10,
  gridVisible: true,
};

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/** Wraps an angle into [-180, 180). */
const wrapDegrees = (degrees: number): number => ((((degrees + 180) % 360) + 360) % 360) - 180;

/** The one place the view's invariants live. */
export function constrainView(view: ViewState): ViewState {
  const { min, max } = view.projection.fovLimits;
  return {
    ...view,
    fov: clamp(view.fov, min, max),
    pitch: clamp(view.pitch, -90, 90),
    yaw: wrapDegrees(view.yaw),
  };
}
