/** Scrolls `container` just enough to show `element`, leaving the rest of the page where it is. */
export function reveal(container: HTMLElement, element: HTMLElement): void {
  const top = element.offsetTop - container.offsetTop;
  const bottom = top + element.offsetHeight;
  container.scrollTop = Math.max(Math.min(container.scrollTop, top), bottom - container.clientHeight);
}
