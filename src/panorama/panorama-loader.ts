interface Size {
  readonly width: number;
  readonly height: number;
}

/** The largest size of the same shape whose longer side fits within maxSide; never enlarges. */
export function fitWithin(size: Size, maxSide: number): Size {
  const scale = Math.min(1, maxSide / Math.max(size.width, size.height));
  return { width: Math.round(size.width * scale), height: Math.round(size.height * scale) };
}

/** Decodes an image and shrinks it to fit the GPU, freeing the full-size copy. */
async function decodePanorama(blob: Blob, maxSide: number): Promise<ImageBitmap> {
  const full = await createImageBitmap(blob);
  const target = fitWithin(full, maxSide);
  if (target.width === full.width && target.height === full.height) return full;
  try {
    return await createImageBitmap(full, {
      resizeWidth: target.width,
      resizeHeight: target.height,
      resizeQuality: 'high',
    });
  } finally {
    full.close();
  }
}

export async function fetchPanorama(url: string, maxSide: number): Promise<ImageBitmap> {
  const response = await fetch(url);
  if (!response.ok)
    throw new Error(`The default panorama did not load (HTTP ${String(response.status)}).`);
  return decodePanorama(await response.blob(), maxSide);
}
