import { requireElement } from './dom';

/**
 * Progress and warnings go to a polite status region; failures to an alert, announced at once.
 * A fatal failure stays: nothing shown later replaces it.
 */
export function createStatus() {
  const info = requireElement('[data-status="info"]', HTMLElement);
  const error = requireElement('[data-status="error"]', HTMLElement);
  let fatal = false;
  const show = (target: HTMLElement | undefined, message = '') => {
    if (fatal) return;
    for (const element of [info, error]) element.hidden = element !== target;
    if (target) target.textContent = message;
  };
  return {
    inform: (message: string) => {
      show(info, message);
    },
    fail: (message: string) => {
      show(error, message);
    },
    clear: () => {
      show(undefined);
    },
    fatal: (message: string) => {
      show(error, message);
      fatal = true;
    },
  };
}
