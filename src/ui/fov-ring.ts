import type { Projection } from '../projection/projection';
import type { Store } from '../view/store';
import type { ViewState } from '../view/view-state';
import { requireElement } from './dom';

const SVG = 'http://www.w3.org/2000/svg';
/** Scale divisions, coarsest first: tick length as a share of the scale height. */
const DIVISIONS = [
  { every: 30, length: 1 },
  { every: 10, length: 0.6 },
  { every: 5, length: 0.35 },
] as const;
const [LABELLED, , FINEST] = DIVISIONS;

/** Engraves the scale for the projection's FOV range, with a number on every labelled division. */
function engraveScale(scale: HTMLElement, { min, max }: Projection['fovLimits']): void {
  const ticks = document.createElementNS(SVG, 'svg');
  ticks.setAttribute('viewBox', `${String(min)} 0 ${String(max - min)} 1`);
  ticks.setAttribute('preserveAspectRatio', 'none');
  const labels: HTMLElement[] = [];

  for (
    let value = Math.ceil(min / FINEST.every) * FINEST.every;
    value <= max;
    value += FINEST.every
  ) {
    const line = document.createElementNS(SVG, 'line');
    const { length } = DIVISIONS.find(({ every }) => value % every === 0) ?? FINEST;
    for (const [name, number] of [
      ['x1', value],
      ['x2', value],
      ['y1', 0],
      ['y2', length],
    ] as const) {
      line.setAttribute(name, String(number));
    }
    line.setAttribute('vector-effect', 'non-scaling-stroke');
    ticks.append(line);

    if (value % LABELLED.every === 0) {
      const label = document.createElement('span');
      label.textContent = String(value);
      label.style.setProperty('--at', String((value - min) / (max - min)));
      labels.push(label);
    }
  }
  scale.replaceChildren(ticks, ...labels);
}

export function bindFovRing(store: Store<ViewState>): void {
  const input = requireElement('#fov', HTMLInputElement);
  const output = requireElement('output[for="fov"]', HTMLOutputElement);
  const scale = requireElement('[data-ring-scale]', HTMLElement);
  let engravedFor: Projection | undefined;

  input.addEventListener('input', () => {
    store.update({ fov: input.valueAsNumber });
  });

  store.subscribe(({ projection, fov }) => {
    if (projection !== engravedFor) {
      input.min = String(projection.fovLimits.min);
      input.max = String(projection.fovLimits.max);
      engraveScale(scale, projection.fovLimits);
      engravedFor = projection;
    }
    input.value = String(Math.round(fov));
    output.textContent = `${fov.toFixed(0)}°`;
  });
}
