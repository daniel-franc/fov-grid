import '@fontsource/barlow-semi-condensed/400.css';
import '@fontsource/barlow-semi-condensed/600.css';
import './styles.css';
import panoramaUrl from './assets/panorama.jpg';
import { newestWins } from './panorama/newest-wins';
import { fetchPanorama, loadPanoramaFile, panoramaWarning } from './panorama/panorama-loader';
import { createPanoramaRenderer } from './render/panorama-renderer';
import { requireElement } from './ui/dom';
import { bindFovRing } from './ui/fov-ring';
import { bindFramePresets } from './ui/frame-presets';
import { bindGridControls } from './ui/grid-controls';
import { bindLookAround } from './ui/look-around';
import { bindPanoramaPicker } from './ui/panorama-picker';
import { bindReadouts } from './ui/readouts';
import { createStatus } from './ui/status';
import { createStore } from './view/store';
import { constrainView, initialView } from './view/view-state';

const canvas = requireElement('canvas', HTMLCanvasElement);
const status = createStatus();
const store = createStore(initialView, constrainView);

/** The view cannot be drawn: only the message is left. */
function stop(message: string): void {
  requireElement('[data-instrument]', HTMLFieldSetElement).disabled = true;
  requireElement('[data-panorama-picker]', HTMLElement).hidden = true;
  status.fatal(message);
}

const renderer = createPanoramaRenderer(canvas, {
  contextLost: () => {
    stop('The graphics context was lost. Reload the page to draw the view again.');
  },
  drawFailed: (message) => {
    stop(`The view could not be drawn. ${message}`);
  },
});

if (renderer) {
  store.subscribe(renderer.render);
  new ResizeObserver(() => {
    store.update({ aspect: Math.max(canvas.clientWidth, 1) / Math.max(canvas.clientHeight, 1) });
  }).observe(canvas);
  bindFramePresets(requireElement('[data-stage]', HTMLElement));
  bindFovRing(store);
  bindGridControls(store);
  bindReadouts(store);
  bindLookAround(canvas, store);

  const settle = newestWins<ImageBitmap>({
    show: (image, newest) => {
      const warning = panoramaWarning(image);
      renderer.setPanorama(image);
      if (!newest) return;
      if (warning) status.inform(warning);
      else status.clear();
    },
    discard: (image) => {
      image.close();
    },
    fail: (error) => {
      status.fail(error instanceof Error ? error.message : String(error));
    },
  });
  const showPanorama = (loading: Promise<ImageBitmap>) => {
    status.inform('Loading panorama…');
    void settle(loading);
  };

  showPanorama(fetchPanorama(panoramaUrl, renderer.maxPanoramaSide));
  bindPanoramaPicker((file) => {
    showPanorama(loadPanoramaFile(file, renderer.maxPanoramaSide));
  });
} else {
  stop(
    'This browser cannot draw the view: it has no WebGL2. Try a current Chrome, Firefox or Safari.',
  );
}
