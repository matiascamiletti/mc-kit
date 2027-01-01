export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface OverlayPosition {
  readonly top: number;
  readonly left: number;
  readonly placement: 'top' | 'bottom';
}

export interface Rect extends Size {
  readonly top: number;
  readonly left: number;
}

/**
 * Places the overlay below its anchor, or above it when it does not fit, relative to the anchor itself.
 * When it is too wide for the space on the right, it goes back to where the anchor ends.
 */
export function overlayPosition(anchor: Rect, overlay: Size, viewport: Size): OverlayPosition {
  const fitsBelow = anchor.top + anchor.height + overlay.height <= viewport.height;
  const overflow = anchor.left + overlay.width - viewport.width;
  const left = overflow > 0 ? Math.max(-anchor.left, Math.min(anchor.width - overlay.width, -overflow)) : 0;
  return fitsBelow
    ? { top: anchor.height, left, placement: 'bottom' }
    : { top: Math.max(-overlay.height, -anchor.top), left, placement: 'top' };
}
