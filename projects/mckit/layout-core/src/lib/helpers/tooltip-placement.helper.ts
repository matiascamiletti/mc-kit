import { MCTooltipPosition } from '../entities/tooltip-position';

interface Size {
  readonly width: number;
  readonly height: number;
}

interface Rect extends Size {
  readonly left: number;
  readonly top: number;
}

interface TooltipSize extends Size {
  /** Space between the tooltip and its host, where the arrow is. */
  readonly gutter: number;
}

interface TooltipPlacement {
  readonly side: MCTooltipPosition;
  readonly left: number;
  readonly top: number;
  /** Center of the arrow of the tooltips that are above or below their host. */
  readonly arrowLeft: number;
}

/** The sides to try for each position, in order. */
const CANDIDATES: Readonly<Record<MCTooltipPosition, readonly MCTooltipPosition[]>> = {
  right: ['right', 'left', 'top', 'bottom'],
  left: ['left', 'right', 'top', 'bottom'],
  top: ['top', 'bottom', 'right', 'left'],
  bottom: ['bottom', 'top', 'right', 'left'],
};

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(value, max));

/** Centers the tooltip on a side of its host: the one of `position` or, when there is no room, the next one that has it. */
export function tooltipPlacement(host: Rect, tooltip: TooltipSize, viewport: Size, position: MCTooltipPosition): TooltipPlacement {
  const { width, height, gutter } = tooltip;
  const right = host.left + host.width;
  const bottom = host.top + host.height;
  const center = host.left + host.width / 2;
  const left = center - width / 2;
  const top = host.top + (host.height - height) / 2;
  const isWhole = top >= 0 && top + height <= viewport.height;
  const sides = {
    right: { left: right + gutter, top, fits: isWhole && right + width + 2 * gutter <= viewport.width },
    left: { left: host.left - gutter - width, top, fits: isWhole && host.left >= width + 2 * gutter },
    top: { left, top: host.top - gutter - height, fits: host.top >= height + 2 * gutter },
    bottom: { left, top: bottom + gutter, fits: bottom + height + 2 * gutter <= viewport.height },
  };
  const side = CANDIDATES[position].find(candidate => sides[candidate].fits) ?? position;
  const leftInWindow = clamp(sides[side].left, 0, viewport.width - width);
  return {
    side,
    left: leftInWindow,
    top: clamp(sides[side].top, 0, viewport.height - height),
    arrowLeft: clamp(center - leftInWindow, gutter, width - gutter),
  };
}
