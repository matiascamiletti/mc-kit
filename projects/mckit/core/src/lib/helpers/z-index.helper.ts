/** Lowest `z-index`, from `minimum` on, that is above every element that contains the given one, like a dialog. */
export function zIndexAbove(element: Element, minimum: number): number {
  const parent = element.parentElement;
  if (!parent) return minimum;
  // `auto` is not a number, so it never wins.
  const zIndex = Number(getComputedStyle(parent).zIndex);
  return zIndexAbove(parent, zIndex >= minimum ? zIndex + 1 : minimum);
}
