/** Finds an element the page must have, of the expected type, or fails loudly at start-up. */
export function requireElement<T extends Element>(
  selector: string,
  type: abstract new () => T,
  root: ParentNode = document,
): T {
  const element = root.querySelector(selector);
  if (!(element instanceof type)) throw new Error(`The page has no ${type.name} at "${selector}".`);
  return element;
}
