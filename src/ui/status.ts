import { requireElement } from './dom';

export interface Status {
  /** Progress and warnings, announced politely. */
  readonly inform: (message: string) => void;
  /** Failures, announced at once. */
  readonly fail: (message: string) => void;
  readonly clear: () => void;
}

export function createStatus(): Status {
  const info = requireElement('[data-status="info"]', HTMLElement);
  const error = requireElement('[data-status="error"]', HTMLElement);
  const show = (target: HTMLElement, message: string) => {
    for (const element of [info, error]) element.hidden = element !== target;
    target.textContent = message;
  };
  return {
    inform: (message) => {
      show(info, message);
    },
    fail: (message) => {
      show(error, message);
    },
    clear: () => {
      info.hidden = true;
      error.hidden = true;
    },
  };
}
