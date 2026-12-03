import { requireElement } from './dom';

/** Progress and warnings go to a polite status region; failures to an alert, announced at once. */
export function createStatus() {
  const info = requireElement('[data-status="info"]', HTMLElement);
  const error = requireElement('[data-status="error"]', HTMLElement);
  const show = (target: HTMLElement, message: string) => {
    for (const element of [info, error]) element.hidden = element !== target;
    target.textContent = message;
  };
  return {
    inform: (message: string) => {
      show(info, message);
    },
    fail: (message: string) => {
      show(error, message);
    },
    clear: () => {
      for (const element of [info, error]) element.hidden = true;
    },
  };
}
