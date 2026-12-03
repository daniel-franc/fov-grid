import '@fontsource/barlow-semi-condensed/400.css';
import '@fontsource/barlow-semi-condensed/600.css';
import './styles.css';
import panoramaUrl from './assets/panorama.jpg';
import { fetchPanorama, loadPanoramaFile, panoramaWarning } from './panorama/panorama-loader';
import { trackCanvasSize } from './render/canvas-size';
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

const renderer = createPanoramaRenderer(canvas, () => {
  status.fail('The graphics context was lost. Reload the page to draw the view again.');
});

if (renderer) {
  store.subscribe(renderer.render);
  trackCanvasSize(canvas, (aspect) => {
    store.update({ aspect });
  });
  bindFramePresets(requireElement('[data-stage]', HTMLElement));
  bindFovRing(store);
  bindGridControls(store);
  bindReadouts(store);
  bindLookAround(canvas, store);

  const showPanorama = (
    loading: Promise<ImageBitmap>,
    describeFailure: (error: unknown) => string,
  ) => {
    status.inform('Loading panorama…');
    loading.then(
      (image) => {
        const warning = panoramaWarning(image);
        renderer.setPanorama(image);
        if (warning) status.inform(warning);
        else status.clear();
      },
      (error: unknown) => {
        status.fail(describeFailure(error));
      },
    );
  };

  showPanorama(
    fetchPanorama(panoramaUrl, renderer.maxPanoramaSide),
    () => 'The default panorama did not load. Open a panorama of your own to continue.',
  );
  bindPanoramaPicker((file) => {
    showPanorama(loadPanoramaFile(file, renderer.maxPanoramaSide), (error) =>
      error instanceof Error ? error.message : String(error),
    );
  });
} else {
  requireElement('[data-instrument]', HTMLFieldSetElement).disabled = true;
  requireElement('.file-button', HTMLElement).hidden = true;
  status.fail(
    'This browser cannot draw the view: it has no WebGL2. Try a current Chrome, Firefox or Safari.',
  );
}
