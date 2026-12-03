import { expect, type Locator, type Page } from '@playwright/test';
import { PNG } from 'pngjs';

/** Opens the app and waits until the default panorama is on screen. */
export async function openApp(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.locator('[data-status="info"]')).toBeHidden();
  await expect(page.getByRole('alert')).toBeHidden();
}

/** The rendered view alone: overlays and the focus outline are left out of the capture. */
const VIEW_ONLY =
  '.status, .file-button { visibility: hidden; } .view { outline: none !important; }';

export const canvasPixels = async (canvas: Locator): Promise<PNG> =>
  PNG.sync.read(await canvas.screenshot({ style: VIEW_ONLY }));

/** Waits for the canvas to differ from an earlier screenshot, then returns it. */
export async function changedPixels(canvas: Locator, before: PNG): Promise<PNG> {
  let after = before;
  await expect
    .poll(async () => {
      after = await canvasPixels(canvas);
      return after.data.equals(before.data);
    })
    .toBe(false);
  return after;
}

/** A 2:1 panorama of one colour, as a file for the picker. */
export function flatPanorama(name: string, rgb: readonly [number, number, number]) {
  const image = new PNG({ width: 64, height: 32 });
  for (let i = 0; i < image.data.length; i += 4) image.data.set([...rgb, 255], i);
  return { name, mimeType: 'image/png', buffer: PNG.sync.write(image) };
}
