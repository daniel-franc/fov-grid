import { fovMetrics } from '../projection/fov-metrics';
import type { Store } from '../view/store';
import type { ViewState } from '../view/view-state';
import { requireElement } from './dom';

const degrees = (value: number) => `${value.toFixed(1)}°`;

export function bindReadouts(store: Store<ViewState>): void {
  const vertical = requireElement('[data-readout="vertical"]', HTMLElement);
  const diagonal = requireElement('[data-readout="diagonal"]', HTMLElement);
  const stretch = requireElement('[data-readout="stretch"]', HTMLElement);

  store.subscribe(({ projection, fov, aspect }) => {
    const metrics = fovMetrics(projection, fov, aspect);
    vertical.textContent = degrees(metrics.verticalFov);
    diagonal.textContent = degrees(metrics.diagonalFov);
    stretch.textContent = `${metrics.edgeStretch.toFixed(2)}×`;
  });
}
