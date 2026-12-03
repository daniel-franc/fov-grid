import type { Store } from '../view/store';
import { dragTurn, keyTurn, wheelZoom } from '../view/view-gestures';
import type { ViewState } from '../view/view-state';

/** Pointer drag, arrow keys and the wheel on the view. */
export function bindLookAround(canvas: HTMLCanvasElement, store: Store<ViewState>): void {
  // One pointer drags, with the main button: a second finger or another button is ignored.
  // Touch pointers are captured implicitly, so the drag follows its own pointerId.
  let drag: { pointerId: number; x: number; y: number } | undefined;

  canvas.addEventListener('pointerdown', (event) => {
    if (drag || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag?.pointerId) return;
    store.update(
      dragTurn(store.get(), event.clientX - drag.x, event.clientY - drag.y, canvas.clientWidth),
    );
    drag = { ...drag, x: event.clientX, y: event.clientY };
  });
  // Follows the pointerup or pointercancel of a captured pointer.
  canvas.addEventListener('lostpointercapture', (event) => {
    if (event.pointerId === drag?.pointerId) drag = undefined;
  });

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
