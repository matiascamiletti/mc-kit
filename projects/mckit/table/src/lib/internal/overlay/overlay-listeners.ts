/** What an overlay takes to open. */
const OPENING_MS = 300;

/**
 * Calls `close` when the overlay of `host` should go away: on clicks outside of the host, when the window is resized or
 * when any of the elements that contain the host is scrolled, except for the page, because the overlay moves with it.
 * The scroll does not count while the overlay is opening: it may be the end of one that the user began before.
 * Returns the function that stops listening.
 */
export function listenOverlayClose(host: HTMLElement, close: () => void): () => void {
  const document = host.ownerDocument;
  const window = document.defaultView;
  const controller = new AbortController();
  const { signal } = controller;
  const openedAt = performance.now();

  document.addEventListener('click', event => {
    if (!host.contains(event.target as Node)) close();
  }, { signal });
  document.addEventListener('scroll', event => {
    const isOpening = performance.now() - openedAt < OPENING_MS;
    if (!isOpening && event.target !== document && (event.target as Node).contains(host)) close();
  }, { signal, capture: true });
  // On touch devices the on-screen keyboard also resizes the window.
  if (window && !isTouchDevice(window)) window.addEventListener('resize', close, { signal });

  return () => controller.abort();
}

function isTouchDevice(window: Window): boolean {
  return 'ontouchstart' in window || window.navigator.maxTouchPoints > 0;
}
