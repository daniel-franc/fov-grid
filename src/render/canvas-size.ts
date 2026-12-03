/** Above 2, extra pixels cost GPU time without a visible gain. */
const MAX_PIXEL_RATIO = 2;

/** Keeps the canvas backing store at its on-screen size and reports its aspect ratio. */
export function trackCanvasSize(
  canvas: HTMLCanvasElement,
  onResize: (aspect: number) => void,
): void {
  new ResizeObserver(() => {
    const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    onResize(canvas.width / canvas.height);
  }).observe(canvas);
}
