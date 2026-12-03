interface Size {
  readonly width: number;
  readonly height: number;
}

const MAX_FILE_MEGABYTES = 50;
/** An equirectangular panorama is twice as wide as it is tall; allow 2% either way. */
const EQUIRECTANGULAR_RATIO = 2;
const RATIO_TOLERANCE = 0.02;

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

/** Fails, whatever the cause, with a message the page can show as it is. */
export async function fetchPanorama(url: string, maxSide: number): Promise<ImageBitmap> {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${String(response.status)}`);
    return await decodePanorama(await response.blob(), maxSide);
  } catch {
    throw new Error('The default panorama did not load. Open a panorama of your own to continue.');
  }
}

/** Checked before decoding: a decoded image takes far more memory than its file. */
export function fileSizeProblem({
  name,
  size,
}: {
  name: string;
  size: number;
}): string | undefined {
  return size > MAX_FILE_MEGABYTES * 1024 ** 2
    ? `"${name}" is larger than ${String(MAX_FILE_MEGABYTES)} MB, the largest panorama this page opens.`
    : undefined;
}

export function panoramaWarning({ width, height }: Size): string | undefined {
  const ratio = width / height;
  return Math.abs(ratio / EQUIRECTANGULAR_RATIO - 1) <= RATIO_TOLERANCE
    ? undefined
    : `This image is ${ratio.toFixed(2)}:1, not 2:1, so it is probably not an equirectangular panorama and the view will look distorted.`;
}

/** Fails with a message the page can show as it is. */
export async function loadPanoramaFile(file: File, maxSide: number): Promise<ImageBitmap> {
  const problem = fileSizeProblem(file);
  if (problem) throw new Error(problem);
  try {
    return await decodePanorama(file, maxSide);
  } catch {
    throw new Error(
      `"${file.name}" could not be read as an image. Choose a JPEG, PNG or WebP panorama; a very large one may not fit in memory.`,
    );
  }
}
