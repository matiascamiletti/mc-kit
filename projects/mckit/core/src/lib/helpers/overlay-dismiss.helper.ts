import { onMovedInPage } from './page-position.helper';

/**
 * Calls `dismiss` when the overlay of `host`, a child of the body, should go away: on Escape, on clicks outside of both,
 * when the window is resized and when a scroll separates them. It stops when `signal` is aborted.
 */
export function onOverlayDismiss(host: Element, overlay: Element, dismiss: () => void, signal: AbortSignal): void {
  const document = host.ownerDocument;
  const window = document.defaultView;
  // What goes after the overlay in the page is inside of it, or was opened later, like the list of a select that is in
  // the overlay and that goes in the body too.
  const isOutside = ({ target }: Event) => target instanceof Node && !host.contains(target)
    && !(overlay.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING);
  let pressedInside = false;

  // While they go down, because what is clicked may leave the page before the event comes back up.
  document.addEventListener('mousedown', event => { pressedInside = !isOutside(event); }, { signal, capture: true });
  document.addEventListener('click', event => {
    // To select a text, the button of the mouse may be pressed inside and released outside.
    if (isOutside(event) && !pressedInside) dismiss();
    pressedInside = false;
  }, { signal, capture: true });
  // On its way up, so what is open inside can close first and keep the key for itself.
  document.addEventListener('keydown', ({ key }) => {
    if (key === 'Escape') dismiss();
  }, { signal });
  // On touch devices the on-screen keyboard also resizes the window.
  if (window && !window.navigator.maxTouchPoints) window.addEventListener('resize', dismiss, { signal });
  onMovedInPage(host, dismiss, signal);
}
