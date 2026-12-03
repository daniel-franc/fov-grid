import { requireElement } from './dom';

interface FramePreset {
  readonly label: string;
  /** Width over height; null fills the space available. */
  readonly ratio: number | null;
}

const FRAME_PRESETS: readonly FramePreset[] = [
  { label: 'Fill window', ratio: null },
  { label: '16:9', ratio: 16 / 9 },
  { label: '21:9', ratio: 21 / 9 },
  { label: '3:2', ratio: 3 / 2 },
  { label: '4:3', ratio: 4 / 3 },
  { label: '1:1', ratio: 1 },
  { label: '9:16', ratio: 9 / 16 },
];

/**
 * Reshapes the stage that holds the canvas. The canvas reports its new size by itself,
 * so the view and the readouts follow without this module knowing about them.
 */
export function bindFramePresets(stage: HTMLElement): void {
  const select = requireElement('select[name="frame"]', HTMLSelectElement);
  select.replaceChildren(
    ...FRAME_PRESETS.map((preset, index) => new Option(preset.label, String(index))),
  );

  const apply = () => {
    const ratio = FRAME_PRESETS[Number(select.value)]?.ratio ?? null;
    stage.dataset.frame = ratio === null ? 'fill' : 'fixed';
    stage.style.setProperty('--frame-ratio', String(ratio ?? 1));
  };
  select.addEventListener('change', apply);
  apply();
}
