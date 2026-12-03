import { expect, test } from '@playwright/test';
import type { PNG } from 'pngjs';
import { canvasPixels, changedPixels, flatPanorama, openApp } from './view';

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const STEP = 15;
/** Pixels either side of a line's expected place: wider than its halo, narrower than a step. */
const WINDOW = 6;

/** How much the grid changed pixel (x, y): the summed difference over the colour channels. */
function changeAt(withGrid: PNG, withoutGrid: PNG, x: number, y: number): number {
  const i = (y * withGrid.width + x) * 4;
  return [0, 1, 2].reduce(
    (sum, c) => sum + Math.abs((withGrid.data[i + c] ?? 0) - (withoutGrid.data[i + c] ?? 0)),
    0,
  );
}

/** The centre of the grid's change along a scan line near `expected`; undefined where none. */
function lineCentre(expected: number, change: (position: number) => number): number | undefined {
  let total = 0;
  let moment = 0;
  for (let p = Math.round(expected) - WINDOW; p <= Math.round(expected) + WINDOW; p++) {
    total += change(p);
    moment += change(p) * p;
  }
  return total > 30 ? moment / total : undefined;
}

/** Red over green at a pixel: high on the two axes, near zero on the other lines. */
function redness(png: PNG, x: number, y: number): number {
  const i = (Math.round(y) * png.width + Math.round(x)) * 4;
  return (png.data[i] ?? 0) - (png.data[i + 1] ?? 0);
}

// Guards the GLSL twin of rectilinear.unproject on a flat grey panorama, so every changed pixel is
// the grid's. Image-plane point (x, y), with x in [-1, 1] and y scaled by the aspect, maps to the
// ray (x·t, y·t, 1), t = tan(FOV / 2): a meridian at θ sits at x = tan θ / t, and on the column
// whose ray has x-component X, the parallel at φ sits at y = tan φ·√(1 + X²) / t.
for (const fov of [60, 120]) {
  test(`grid lines sit where the rectilinear projection puts their angles at ${String(fov)}° (FG-AC-04)`, async ({
    page,
  }) => {
    await openApp(page);
    const canvas = page.locator('canvas');
    const panorama = await canvasPixels(canvas);
    await page
      .locator('input[name="panorama"]')
      .setInputFiles(flatPanorama('grey.png', [128, 128, 128]));
    const flat = await changedPixels(canvas, panorama);
    await expect(page.locator('[data-status="info"]')).toBeHidden();
    await page.getByText(`${String(STEP)}°`, { exact: true }).click();
    const stepped = await changedPixels(canvas, flat);
    await page.locator('#fov').fill(String(fov));
    await expect(page.locator('output[for="fov"]')).toHaveText(`${String(fov)}°`);
    const withGrid = await changedPixels(canvas, stepped);
    await page.getByRole('checkbox', { name: 'Grid' }).uncheck();
    const withoutGrid = await changedPixels(canvas, withGrid);

    const { width, height } = withGrid;
    const t = Math.tan(toRadians(fov / 2));
    const columnAt = (x: number) => ((1 + x) / 2) * width - 0.5;
    const rowAt = (y: number) => height / 2 - (y * width) / 2 - 0.5;
    const inView = (position: number, size: number) =>
      position > WINDOW + 1 && position < size - WINDOW - 2;
    const angles = Array.from({ length: 35 }, (_, i) => (i - 17) * 5);

    // Meridians, along a row 7.5° above the centre: clear of every parallel across the view.
    const row = Math.round(rowAt(Math.tan(toRadians(STEP / 2)) / t));
    for (const theta of angles) {
      const expected = columnAt(Math.tan(toRadians(theta)) / t);
      if (!inView(expected, width)) continue;
      const centre = lineCentre(expected, (x) => changeAt(withGrid, withoutGrid, x, row));
      if (theta % STEP !== 0) {
        expect(centre, `no meridian at ${String(theta)}°`).toBeUndefined();
        continue;
      }
      expect(centre, `meridian at ${String(theta)}°`).toBeDefined();
      expect(
        Math.abs((centre ?? 0) - expected),
        `meridian at ${String(theta)}°`,
      ).toBeLessThanOrEqual(1);
      const red = redness(withGrid, centre ?? expected, row);
      if (theta === 0) expect(red, 'meridian at 0° in the axis red').toBeGreaterThan(100);
      else expect(red, `meridian at ${String(theta)}° in the line colour`).toBeLessThan(30);
    }

    // Parallels, down the column halfway between the centre meridian and the next one.
    const column = Math.round(columnAt(Math.tan(toRadians(STEP / 2)) / t));
    const rayX = ((2 * (column + 0.5)) / width - 1) * t;
    for (const phi of angles) {
      const expected = rowAt((Math.tan(toRadians(phi)) * Math.hypot(1, rayX)) / t);
      if (!inView(expected, height)) continue;
      const centre = lineCentre(expected, (y) => changeAt(withGrid, withoutGrid, column, y));
      if (phi % STEP !== 0) {
        expect(centre, `no parallel at ${String(phi)}°`).toBeUndefined();
        continue;
      }
      expect(centre, `parallel at ${String(phi)}°`).toBeDefined();
      expect(Math.abs((centre ?? 0) - expected), `parallel at ${String(phi)}°`).toBeLessThanOrEqual(
        1,
      );
      const red = redness(withGrid, column, centre ?? expected);
      if (phi === 0) expect(red, 'parallel at 0° in the axis red').toBeGreaterThan(100);
      else expect(red, `parallel at ${String(phi)}° in the line colour`).toBeLessThan(30);
    }
  });
}
