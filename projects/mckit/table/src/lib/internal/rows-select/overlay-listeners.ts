/**
 * Calls `close` when the overlay of `host` should go away: on outside clicks, when the window is resized
 * or when any of the elements that contain it is scrolled. Returns the function that stops listening.
 */
export function listenOverlayClose(host: HTMLElement, close: () => void): () => void {
  const document = host.ownerDocument;
  const window = document.defaultView;
  const controller = new AbortController();
  const { signal } = controller;

  const closeWhen = (condition: (target: Node) => boolean) => (event: Event) => {
    if (condition(event.target as Node)) close();
  };

  document.addEventListener('click', closeWhen(target => !host.contains(target)), { signal });
  document.addEventListener('scroll', closeWhen(target => target.contains(host)), { signal, capture: true });
  // On touch devices the on-screen keyboard also resizes the window.
  if (window && !isTouchDevice(window)) window.addEventListener('resize', close, { signal });

  return () => controller.abort();
}

function isTouchDevice(window: Window): boolean {
  return 'ontouchstart' in window || window.navigator.maxTouchPoints > 0;
}
