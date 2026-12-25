import { Rect, Size } from '../overlay/overlay-position';

export type TooltipSide = 'right' | 'left';

export interface TooltipPlacement {
  readonly side: TooltipSide;
  readonly left: number;
  readonly top: number;
}

/** Centers the tooltip on the right of its host or, when there is no room, on the left, without leaving the window. */
export function tooltipPlacement(host: Rect, tooltip: Size, viewport: Size): TooltipPlacement {
  const right = host.left + host.width;
  const fitsOnRight = right + tooltip.width <= viewport.width;
  const top = host.top + (host.height - tooltip.height) / 2;
  return {
    side: fitsOnRight ? 'right' : 'left',
    left: fitsOnRight ? right : host.left - tooltip.width,
    top: Math.max(0, Math.min(top, viewport.height - tooltip.height)),
  };
}
