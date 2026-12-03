import { requireElement } from './dom';

export function bindPanoramaPicker(onFile: (file: File) => void): void {
  const input = requireElement('input[name="panorama"]', HTMLInputElement);
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    // Cleared, so choosing the same file again still counts as a change.
    input.value = '';
    if (file) onFile(file);
  });
}
