import { projectionById, projections } from '../projection/projections';
import type { Store } from '../view/store';
import { GRID_STEPS, type GridStep, type ViewState } from '../view/view-state';
import { requireElement } from './dom';

const isGridStep = (value: number): value is GridStep => GRID_STEPS.some((step) => step === value);

/** The grid switch, its step detents and the projection selector. */
export function bindGridControls(store: Store<ViewState>): void {
  const visible = requireElement('input[name="grid"]', HTMLInputElement);
  const steps = requireElement('[data-grid-steps]', HTMLElement);
  const projection = requireElement('select[name="projection"]', HTMLSelectElement);

  steps.replaceChildren(
    ...GRID_STEPS.map((step) => {
      const label = document.createElement('label');
      const radio = Object.assign(document.createElement('input'), {
        type: 'radio',
        name: 'grid-step',
        value: String(step),
      });
      label.append(radio, `${String(step)}°`);
      return label;
    }),
  );
  projection.replaceChildren(...projections.map(({ id, label }) => new Option(label, id)));

  visible.addEventListener('change', () => {
    store.update({ gridVisible: visible.checked });
  });
  steps.addEventListener('change', (event) => {
    const step = event.target instanceof HTMLInputElement ? Number(event.target.value) : NaN;
    if (isGridStep(step)) store.update({ gridStep: step });
  });
  projection.addEventListener('change', () => {
    const chosen = projectionById(projection.value);
    if (chosen) store.update({ projection: chosen });
  });

  store.subscribe((view) => {
    visible.checked = view.gridVisible;
    for (const radio of steps.querySelectorAll('input')) {
      radio.checked = Number(radio.value) === view.gridStep;
    }
    projection.value = view.projection.id;
  });
}
