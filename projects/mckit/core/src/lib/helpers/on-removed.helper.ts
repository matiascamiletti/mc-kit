/** Calls `callback` once the element is no longer in the page, for example when the animation that takes it away ends. */
export function onRemoved(element: Element, callback: () => void): void {
  if (!element.isConnected) {
    callback();
    return;
  }
  const observer = new MutationObserver(() => {
    if (element.isConnected) return;
    observer.disconnect();
    callback();
  });
  observer.observe(element.ownerDocument.body, { childList: true, subtree: true });
}
