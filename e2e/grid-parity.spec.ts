import { expect, test } from '@playwright/test';
import type { PNG } from 'pngjs';
import { canvasPixels, changedPixels, openApp } from './view';

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Whether the grid changed any pixel within 1 px of (x, y). */
function gridDrawnNear(withGrid: PNG, withoutGrid: PNG, x: number, y: number): boolean {
  for (let dx = -1; dx <= 1; dx++) {
    const i = (y * withGrid.width + Math.round(x) + dx) * 4;
    const change = [0, 1, 2].reduce(
      (sum, c) => sum + Math.abs((withGrid.data[i + c] ?? 0) - (withoutGrid.data[i + c] ?? 0)),
      0,
    );
    if (change > 30) return true;
  }
  return false;
}

// Guards the GLSL twin of rectilinear.unproject: a line at camera longitude θ must sit at
// x = tan θ / tan(FOV / 2) on the image plane, the formula the TypeScript tests prove.
test('grid lines sit where the rectilinear projection puts their angles (FG-AC-04)', async ({
  page,
}) => {
  await openApp(page);
  await page.getByText('15°', { exact: true }).click();
  const canvas = page.locator('canvas');
  const withGrid = await canvasPixels(canvas);
  await page.getByRole('checkbox', { name: 'Grid' }).uncheck();
  const withoutGrid = await changedPixels(canvas, withGrid);

  const { width, height } = withGrid;
  const halfFovTan = Math.tan(toRadians(90 / 2));
  const columnAt = (degrees: number) =>
    ((1 + Math.tan(toRadians(degrees)) / halfFovTan) / 2) * width - 0.5;
  // A row 7.5° above the centre: between the horizon and the 15° parallel along its whole length.
  const row = Math.round(((1 - (Math.tan(toRadians(7.5)) * width) / height) / 2) * height);

  for (const degrees of [-30, -15, 0, 15, 30]) {
    expect(
      gridDrawnNear(withGrid, withoutGrid, columnAt(degrees), row),
      `${String(degrees)}°`,
    ).toBe(true);
  }
  // Free of lines with a 15° step, but not with a 5° or 10° one: proves the step too.
  for (const degrees of [-22.5, -10, -5, 5, 10, 22.5]) {
    expect(
      gridDrawnNear(withGrid, withoutGrid, columnAt(degrees), row),
      `${String(degrees)}°`,
    ).toBe(false);
  }
});
