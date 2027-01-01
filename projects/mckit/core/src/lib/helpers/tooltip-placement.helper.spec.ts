import { MCTooltipPosition } from '../entities/tooltip-position';
import { tooltipPlacement } from './tooltip-placement.helper';

describe('tooltipPlacement', () => {
  const viewport = { width: 1000, height: 700 };
  const tooltip = { width: 36, height: 26, gutter: 4 };
  const place = (position: MCTooltipPosition, left: number, top: number, width = 32) =>
    tooltipPlacement({ left, top, width, height: 32 }, tooltip, viewport, position);
  const side = (...args: Parameters<typeof place>) => place(...args).side;

  it('should go where it is asked for, centered and with room for the arrow', () => {
    expect(place('right', 300, 100)).toEqual(jasmine.objectContaining({ side: 'right', left: 336, top: 103 }));
    expect(place('left', 300, 100)).toEqual(jasmine.objectContaining({ side: 'left', left: 260, top: 103 }));
    expect(place('top', 300, 100)).toEqual({ side: 'top', left: 298, top: 70, arrowLeft: 18 });
    expect(place('bottom', 300, 100)).toEqual({ side: 'bottom', left: 298, top: 136, arrowLeft: 18 });
  });

  it('should go to the opposite side when there is no room', () => {
    expect([side('right', 924, 100), side('right', 925, 100)]).toEqual(['right', 'left']);
    expect([side('left', 44, 100), side('left', 43, 100)]).toEqual(['left', 'right']);
    expect([side('top', 300, 34), side('top', 300, 33)]).toEqual(['top', 'bottom']);
    expect([side('bottom', 300, 634), side('bottom', 300, 635)]).toEqual(['bottom', 'top']);
  });

  it('should go above or below when there is no room on either side, or when it would not be whole', () => {
    expect([side('right', 10, 100, 980), side('left', 10, 100, 980), side('right', 10, 0, 980)]).toEqual(['top', 'top', 'bottom']);
    expect([side('right', 300, -4), side('right', 300, 672)]).toEqual(['bottom', 'top']);
  });

  it('should stay in the window next to its edges, with the arrow still pointing at the host', () => {
    expect(place('bottom', 0, 100, 10)).toEqual(jasmine.objectContaining({ left: 0, arrowLeft: 5 }));
    expect(place('top', 990, 100, 10)).toEqual(jasmine.objectContaining({ left: 964, arrowLeft: 31 }));
  });

  it('should keep the arrow together with the tooltip when the center of the host is out of the window', () => {
    expect([place('bottom', -30, 100, 40).arrowLeft, place('top', 990, 100, 40).arrowLeft]).toEqual([4, 32]);
  });

  it('should be seen even when there is no room anywhere', () => {
    const { side, left, top } = tooltipPlacement({ left: 0, top: 0, width: 50, height: 40 }, tooltip, { width: 50, height: 40 }, 'right');
    expect([side, left, top]).toEqual(['right', 14, 7]);
  });
});
