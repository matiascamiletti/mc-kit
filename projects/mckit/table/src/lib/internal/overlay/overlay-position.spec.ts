import { overlayPosition } from './overlay-position';

describe('overlayPosition', () => {
  const viewport = { width: 1000, height: 800 };
  const overlay = { width: 60, height: 120 };

  it('should open below when it fits', () => {
    expect(overlayPosition({ top: 100, left: 50, width: 60, height: 30 }, overlay, viewport))
      .toEqual({ top: 30, left: 0, placement: 'bottom' });
  });

  it('should open above when it does not fit below, without leaving the viewport', () => {
    expect(overlayPosition({ top: 700, left: 50, width: 60, height: 30 }, overlay, viewport).top).toBe(-120);
    expect(overlayPosition({ top: 70, left: 50, width: 60, height: 30 }, overlay, { width: 1000, height: 150 }))
      .toEqual({ top: -70, left: 0, placement: 'top' });
  });

  it('should move away from the right edge', () => {
    expect(overlayPosition({ top: 0, left: 980, width: 60, height: 30 }, overlay, viewport).left).toBe(-40);
    expect(overlayPosition({ top: 0, left: 20, width: 60, height: 30 }, { width: 1200, height: 9 }, viewport).left).toBe(-20);
  });

  it('should go back to where the anchor ends when it is wider than the anchor', () => {
    expect(overlayPosition({ top: 0, left: 900, width: 60, height: 30 }, { width: 150, height: 9 }, viewport).left).toBe(-90);
    expect(overlayPosition({ top: 0, left: 850, width: 60, height: 30 }, { width: 150, height: 9 }, viewport).left).toBe(0);
  });
});
