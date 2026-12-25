export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface OverlayPosition {
  readonly top: number;
  readonly left: number;
  readonly placement: 'top' | 'bottom';
}

type Anchor = Size & { readonly top: number; readonly left: number };

/** Places the overlay below its anchor, or above it when it does not fit, relative to the anchor itself. */
export function overlayPosition(anchor: Anchor, overlay: Size, viewport: Size): OverlayPosition {
  const fitsBelow = anchor.top + anchor.height + overlay.height <= viewport.height;
  const overflow = anchor.left + overlay.width - viewport.width;
  const left = overlay.width > viewport.width ? -anchor.left : -Math.max(0, overflow);
  return fitsBelow
    ? { top: anchor.height, left, placement: 'bottom' }
    : { top: Math.max(-overlay.height, -anchor.top), left, placement: 'top' };
}
