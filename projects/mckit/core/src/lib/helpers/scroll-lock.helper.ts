interface Lock {
  count: number;
  readonly overflow: string;
  readonly paddingRight: string;
}

const locks = new WeakMap<Document, Lock>();

/**
 * Stops the scroll of the page, and keeps the room of its scrollbar so nothing moves. Returns the function that gives
 * it back, once everything that stopped it has done the same.
 */
export function lockPageScroll(document: Document): () => void {
  const { body, documentElement, defaultView } = document;
  const lock = locks.get(document) ?? { count: 0, overflow: body.style.overflow, paddingRight: body.style.paddingRight };
  if (!lock.count++) {
    locks.set(document, lock);
    const scrollbar = (defaultView?.innerWidth ?? 0) - documentElement.clientWidth;
    if (scrollbar > 0) body.style.paddingRight = `${parseFloat(getComputedStyle(body).paddingRight) + scrollbar}px`;
    body.style.overflow = 'hidden';
  }

  let isLocked = true;
  return () => {
    if (!isLocked) return;
    isLocked = false;
    if (--lock.count) return;
    locks.delete(document);
    body.style.overflow = lock.overflow;
    body.style.paddingRight = lock.paddingRight;
  };
}
