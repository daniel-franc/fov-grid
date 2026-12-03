import type { Store } from '../view/store';
import type { ViewState } from '../view/view-state';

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

/** Dragging across the whole width turns the view by the horizontal FOV. */
export function bindLookAround(canvas: HTMLCanvasElement, store: Store<ViewState>): void {
  let last: { x: number; y: number } | undefined;

  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    last = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!last || !canvas.hasPointerCapture(event.pointerId)) return;
    const { fov, yaw, pitch } = store.get();
    const degreesPerPixel = fov / canvas.clientWidth;
    store.update({
      yaw: yaw - (event.clientX - last.x) * degreesPerPixel,
      pitch: pitch + (event.clientY - last.y) * degreesPerPixel,
    });
    last = { x: event.clientX, y: event.clientY };
  });
  const release = () => {
    last = undefined;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  canvas.addEventListener('keydown', (event) => {
    const turn = KEY_TURNS[event.key];
    if (!turn) return;
    event.preventDefault();
    const { fov, yaw, pitch } = store.get();
    store.update({ yaw: yaw + turn[0] * fov, pitch: pitch + turn[1] * fov });
  });

  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      const pixels = event.deltaY * (WHEEL_PIXELS[event.deltaMode] ?? 1);
      store.update({ fov: store.get().fov * Math.exp(pixels * ZOOM_PER_PIXEL) });
    },
    { passive: false },
  );
}
