const CANDIDATES = 'a[href], area[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable], [tabindex]';

/** The elements inside of `root` that the Tab key can reach, in the order of the page. */
export function tabbableElements(root: Element): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(CANDIDATES)).filter(element =>
    element.tabIndex >= 0 && !element.matches(':disabled, [inert], [inert] *') && isVisible(element));
}

function isVisible(element: HTMLElement): boolean {
  // The tests of an application may run without a real browser.
  return typeof element.checkVisibility !== 'function' || element.checkVisibility({ visibilityProperty: true });
}
