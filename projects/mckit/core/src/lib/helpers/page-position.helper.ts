/** Where the element is in the page. It does not change when the page is scrolled, unless the element is fixed. */
function positionInPage(element: Element): { readonly left: number; readonly top: number } {
  const { left, top } = element.getBoundingClientRect();
  const { scrollLeft, scrollTop } = element.ownerDocument.documentElement;
  return { left: left + scrollLeft, top: top + scrollTop };
}

/**
 * Calls `moved` when a scroll takes the element to another place of the page, until `signal` is aborted. What floats
 * next to the element belongs to the page, so then it is no longer next to it.
 */
export function onMovedInPage(element: Element, moved: () => void, signal: AbortSignal): void {
  const { left, top } = positionInPage(element);
  element.ownerDocument.addEventListener('scroll', () => {
    const now = positionInPage(element);
    // Less than a pixel is just rounding.
    if (Math.hypot(now.left - left, now.top - top) > 1) moved();
  }, { signal, capture: true });
}
