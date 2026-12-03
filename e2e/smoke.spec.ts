import { expect, test } from '@playwright/test';
import { PNG } from 'pngjs';
import { canvasPixels, changedPixels, flatPanorama, openApp } from './view';

test('draws the default panorama at 90° with WebGL2 (FG-AC-01)', async ({ page }) => {
  await openApp(page);
  const hasWebGL2 = await page.evaluate(
    () => document.createElement('canvas').getContext('webgl2') !== null,
  );
  expect(hasWebGL2).toBe(true);
  await expect(page.locator('output[for="fov"]')).toHaveText('90°');
  await expect(page.getByRole('checkbox', { name: 'Grid' })).toBeChecked();

  const { data } = await canvasPixels(page.locator('canvas'));
  const colours = new Set<number>();
  for (let i = 0; i < data.length; i += 4 * 97) colours.add(data.readUInt32BE(i));
  expect(colours.size).toBeGreaterThan(500);
});

test('the FOV ring redraws the view and updates the readouts (FG-AC-02, FG-AC-03)', async ({
  page,
}) => {
  await openApp(page);
  const canvas = page.locator('canvas');
  const before = await canvasPixels(canvas);

  await page.locator('#fov').fill('120');

  await expect(page.locator('output[for="fov"]')).toHaveText('120°');
  await expect(page.locator('[data-readout="stretch"]')).toHaveText('4.00×');
  await changedPixels(canvas, before);
});

test('arrow keys turn the focused view (FG-AC-05)', async ({ page }) => {
  await openApp(page);
  const canvas = page.locator('canvas');
  await canvas.focus();
  const before = await canvasPixels(canvas);

  await page.keyboard.press('ArrowRight');

  await changedPixels(canvas, before);
});

test('one pointer with the main button turns the view; other buttons and fingers do not (FG-AC-05)', async ({
  page,
}) => {
  await openApp(page);
  const canvas = page.locator('canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('The view has no box.');
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const before = await canvasPixels(canvas);

  // The right button does not drag.
  await page.mouse.move(x, y);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(x + 200, y);
  await page.mouse.up({ button: 'right' });

  // Finger A drags 100 px; finger B, down after it, moves before and after A and is ignored.
  const touch = await page.context().newCDPSession(page);
  const fingers = async (type: 'touchStart' | 'touchMove' | 'touchEnd', ...xs: number[]) => {
    await touch.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: xs.map((fingerX, id) => ({ x: fingerX, y, id })),
    });
  };
  await fingers('touchStart', x);
  await fingers('touchStart', x, x + 300);
  await fingers('touchMove', x, x + 340);
  await fingers('touchMove', x + 100, x + 340);
  await fingers('touchMove', x + 100, x + 380);
  await fingers('touchEnd');
  await changedPixels(canvas, before);

  // Dragging 100 px back with the mouse restores the first view exactly, even though another
  // pointer loses its capture meanwhile (CDP cannot lift one finger alone, so that is dispatched).
  await page.mouse.move(x + 100, y);
  await page.mouse.down();
  await canvas.dispatchEvent('lostpointercapture', { pointerId: 99 });
  await page.mouse.move(x, y);
  await page.mouse.up();
  await expect.poll(async () => (await canvasPixels(canvas)).data.equals(before.data)).toBe(true);
});

test('a square frame shows equal horizontal and vertical FOV (FG-AC-11)', async ({ page }) => {
  await openApp(page);

  await page.getByLabel('Frame').selectOption({ label: '1:1' });

  await expect(page.locator('[data-readout="vertical"]')).toHaveText('90.0°');
  const box = await page.locator('canvas').boundingBox();
  expect(box && Math.abs(box.width - box.height)).toBeLessThanOrEqual(1);
});

test('a file that is not an image shows an error and keeps the panorama (FG-AC-06)', async ({
  page,
}) => {
  await openApp(page);
  const canvas = page.locator('canvas');
  const before = await canvasPixels(canvas);

  await page.locator('input[name="panorama"]').setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('not an image'),
  });

  await expect(page.getByRole('alert')).toContainText('"notes.txt" could not be read as an image');
  expect((await canvasPixels(canvas)).data.equals(before.data)).toBe(true);
});

test('an image that is not 2:1 is shown with a warning (FG-AC-06)', async ({ page }) => {
  await openApp(page);
  const canvas = page.locator('canvas');
  const before = await canvasPixels(canvas);
  const image = new PNG({ width: 40, height: 30 });
  image.data.fill(200);

  await page.locator('input[name="panorama"]').setInputFiles({
    name: 'photo.png',
    mimeType: 'image/png',
    buffer: PNG.sync.write(image),
  });

  await expect(page.locator('[data-status="info"]')).toContainText('not 2:1');
  await changedPixels(canvas, before);
});

test('a missing default panorama asks for a file (FG-AC-08)', async ({ page }) => {
  await page.route('**/assets/panorama-*.jpg', (route) => route.fulfill({ status: 404 }));
  await page.goto('/');

  await expect(page.getByRole('alert')).toContainText('Open a panorama of your own');
});

test('without WebGL2 the page says so and disables the controls (FG-AC-07)', async ({ page }) => {
  await page.addInitScript(() => {
    // Re-applied below with the canvas as `this`.
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: Parameters<typeof getContext>
    ) {
      return args[0] === 'webgl2' ? null : getContext.apply(this, args);
    } as typeof getContext;
  });
  await page.goto('/');

  await expect(page.getByRole('alert')).toContainText('no WebGL2');
  await expect(page.locator('#fov')).toBeDisabled();
});

test('a lost graphics context asks for a reload, and nothing hides the message (FG-AC-09)', async ({
  page,
}) => {
  await openApp(page);

  await page.evaluate(() => {
    document
      .querySelector('canvas')
      ?.getContext('webgl2')
      ?.getExtension('WEBGL_lose_context')
      ?.loseContext();
  });

  const alert = page.getByRole('alert');
  await expect(alert).toContainText('Reload the page');
  await expect(page.locator('#fov')).toBeDisabled();
  await expect(page.locator('[data-panorama-picker]')).toBeHidden();
  // The picker is hidden; a file set on its input anyway must not replace the message.
  await page
    .locator('input[name="panorama"]')
    .setInputFiles(flatPanorama('grey.png', [128, 128, 128]));
  await expect(alert).toBeVisible();
});

test('a shader that fails to compile shows an error (FG-AC-07)', async ({ page }) => {
  await page.route('**/assets/index-*.js', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replaceAll('#version 300 es', '#version 999 es');
    await route.fulfill({ response, body });
  });
  await page.goto('/');

  await expect(page.getByRole('alert')).toContainText('The view could not be drawn');
  await expect(page.locator('#fov')).toBeDisabled();
});
