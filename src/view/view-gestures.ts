import type { ViewState } from './view-state';

type ViewPatch = Partial<Pick<ViewState, 'fov' | 'yaw' | 'pitch'>>;

/** Arrow keys turn the view by a tenth of the FOV: [yaw, pitch] per press. */
const KEY_TURNS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-0.1, 0],
  ArrowRight: [0.1, 0],
  ArrowUp: [0, 0.1],
  ArrowDown: [0, -0.1],
};

/** Pixels per wheel unit, by WheelEvent.deltaMode: pixels, lines, pages. */
const WHEEL_PIXELS = [1, 16, 800] as const;
const ZOOM_PER_PIXEL = 0.0015;

/** Dragging across the whole width turns the view by the horizontal FOV, as if grabbing the scene. */
export function dragTurn(view: ViewState, dx: number, dy: number, width: number): ViewPatch {
  const degreesPerPixel = view.fov / width;
  return { yaw: view.yaw - dx * degreesPerPixel, pitch: view.pitch + dy * degreesPerPixel };
}

/** Undefined for a key that does not turn the view. */
export function keyTurn(view: ViewState, key: string): ViewPatch | undefined {
  const turn = KEY_TURNS[key];
  return turn && { yaw: view.yaw + turn[0] * view.fov, pitch: view.pitch + turn[1] * view.fov };
}

/** Scales the FOV, so each wheel notch zooms by the same ratio at any FOV. */
export function wheelZoom(view: ViewState, deltaY: number, deltaMode: number): ViewPatch {
  const pixels = deltaY * (WHEEL_PIXELS[deltaMode] ?? 1);
  return { fov: view.fov * Math.exp(pixels * ZOOM_PER_PIXEL) };
}
