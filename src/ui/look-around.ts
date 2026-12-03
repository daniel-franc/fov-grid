import type { Store } from '../view/store';
import { dragTurn, keyTurn, wheelZoom } from '../view/view-gestures';
import type { ViewState } from '../view/view-state';

/** Pointer drag, arrow keys and the wheel on the view. */
export function bindLookAround(canvas: HTMLCanvasElement, store: Store<ViewState>): void {
  let last: { x: number; y: number } | undefined;

  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    last = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!last || !canvas.hasPointerCapture(event.pointerId)) return;
    store.update(
      dragTurn(store.get(), event.clientX - last.x, event.clientY - last.y, canvas.clientWidth),
    );
    last = { x: event.clientX, y: event.clientY };
  });
  const release = () => {
    last = undefined;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  canvas.addEventListener('keydown', (event) => {
    const turn = keyTurn(store.get(), event.key);
    if (!turn) return;
    event.preventDefault();
    store.update(turn);
  });

  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      store.update(wheelZoom(store.get(), event.deltaY, event.deltaMode));
    },
    { passive: false },
  );
}
