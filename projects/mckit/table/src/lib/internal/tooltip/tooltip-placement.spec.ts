import { tooltipPlacement } from './tooltip-placement';

describe('tooltipPlacement', () => {
  const viewport = { width: 1000, height: 700 };
  const tooltip = { width: 44, height: 26 };
  const place = (left: number, top: number) => tooltipPlacement({ left, top, width: 32, height: 32 }, tooltip, viewport);

  it('should go to the right of the button, centered', () => {
    expect(place(300, 100)).toEqual({ side: 'right', left: 332, top: 103 });
    expect(place(924, 100).side).toBe('right');
  });

  it('should go to the left when there is no room on the right', () => {
    expect(place(925, 100)).toEqual({ side: 'left', left: 881, top: 103 });
  });

  it('should stay in the window when part of the button is out of it', () => {
    expect(place(300, 690).top).toBe(674);
    expect(place(300, -20).top).toBe(0);
  });
});
