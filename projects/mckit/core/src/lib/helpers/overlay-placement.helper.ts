interface Size {
  readonly width: number;
  readonly height: number;
}

interface Rect extends Size {
  readonly left: number;
  readonly top: number;
}

interface OverlaySize extends Size {
  /** Space between the overlay and its host. */
  readonly gutter: number;
}

interface OverlayPlacement {
  /** Side of the host where the overlay is, or nothing when it does not fit on any and goes over the host. */
  readonly side: 'top' | 'bottom' | undefined;
  readonly left: number;
  readonly top: number;
}

/**
 * Places a panel below its host, or above it when there is no room. Both start at the same point, or end at the same one
 * when the panel does not fit on the right. With `isAbove` it stays above while it fits there.
 */
export function overlayPlacement(host: Rect, overlay: OverlaySize, viewport: Size, isAbove = false): OverlayPlacement {
  const { width, height, gutter } = overlay;
  const below = host.top + host.height + gutter;
  const above = host.top - gutter - height;
  const fitsBelow = below + height <= viewport.height && !(isAbove && above >= 0);
  const fitsOnTheRight = host.left + width <= viewport.width;
  return {
    side: fitsBelow ? 'bottom' : above >= 0 ? 'top' : undefined,
    left: Math.max(0, fitsOnTheRight ? host.left : host.left + host.width - width),
    top: fitsBelow ? below : Math.max(0, above),
  };
}
