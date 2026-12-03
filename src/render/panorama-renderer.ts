import { toRadians } from '../angles';
import type { Projection } from '../projection/projection';
import { cameraRotation } from '../view/camera';
import type { ViewState } from '../view/view-state';
import { createProgram } from './gl-program';
import { fragmentSource, vertexSource } from './panorama-shaders';

export interface PanoramaRenderer {
  /** The largest panorama side this GPU takes, capped to keep memory reasonable. */
  readonly maxPanoramaSide: number;
  readonly setPanorama: (image: ImageBitmap) => void;
  /** Draws the view on the next animation frame; several calls in one frame draw once. */
  readonly render: (view: ViewState) => void;
}

/** 8192 × 4096 with mipmaps takes about 170 MB of GPU memory. */
const PANORAMA_SIDE_CAP = 8192;

/** Above 2, extra pixels cost GPU time without a visible gain. */
const MAX_PIXEL_RATIO = 2;

function createPanoramaProgram(gl: WebGL2RenderingContext, projection: Projection) {
  const program = createProgram(gl, vertexSource, fragmentSource(projection));
  const at = (name: string) => gl.getUniformLocation(program, name);
  return {
    projection,
    program,
    rotation: at('uRotation'),
    halfFov: at('uHalfFov'),
    aspect: at('uAspect'),
    gridStep: at('uGridStep'),
    gridOpacity: at('uGridOpacity'),
    pixelRatio: at('uPixelRatio'),
  };
}

/** Ways the view stops being drawable. */
export interface RendererFailures {
  readonly contextLost: () => void;
  /** A shader failed to compile or link, with the driver's log in the message. */
  readonly drawFailed: (message: string) => void;
}

/** Returns null when the browser has no WebGL2. */
export function createPanoramaRenderer(
  canvas: HTMLCanvasElement,
  failures: RendererFailures,
): PanoramaRenderer | null {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
  return gl && rendererFor(gl, canvas, failures);
}

function rendererFor(
  gl: WebGL2RenderingContext,
  canvas: HTMLCanvasElement,
  failures: RendererFailures,
): PanoramaRenderer {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  let current: ReturnType<typeof createPanoramaProgram> | undefined;
  let latest: ViewState | undefined;
  let frameRequested = false;

  canvas.addEventListener('webglcontextlost', failures.contextLost);

  /** Resizing clears the canvas, so it happens here, in the same frame as the draw. */
  function fitBackingStore(pixelRatio: number): void {
    const width = Math.max(1, Math.round(canvas.clientWidth * pixelRatio));
    const height = Math.max(1, Math.round(canvas.clientHeight * pixelRatio));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
  }

  function draw(view: ViewState): void {
    if (current?.projection !== view.projection) {
      if (current) gl.deleteProgram(current.program);
      current = createPanoramaProgram(gl, view.projection);
    }
    const pixelRatio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
    fitBackingStore(pixelRatio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(current.program);
    gl.uniformMatrix3fv(current.rotation, false, cameraRotation(view.yaw, view.pitch));
    gl.uniform1f(current.halfFov, toRadians(view.fov) / 2);
    gl.uniform1f(current.aspect, view.aspect);
    gl.uniform1f(current.gridStep, toRadians(view.gridStep));
    gl.uniform1f(current.gridOpacity, view.gridVisible ? 1 : 0);
    gl.uniform1f(current.pixelRatio, pixelRatio);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function render(view: ViewState): void {
    latest = view;
    if (frameRequested) return;
    frameRequested = true;
    requestAnimationFrame(() => {
      frameRequested = false;
      if (!latest) return;
      try {
        draw(latest);
      } catch (error) {
        failures.drawFailed(error instanceof Error ? error.message : String(error));
      }
    });
  }

  function setPanorama(image: ImageBitmap): void {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    image.close();
    if (latest) render(latest);
  }

  // MAX_TEXTURE_SIZE is a GLint by the WebGL specification; getParameter is typed any.
  const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
  return { maxPanoramaSide: Math.min(maxTextureSize, PANORAMA_SIDE_CAP), setPanorama, render };
}
