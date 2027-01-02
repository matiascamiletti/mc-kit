import { overlayPlacement } from './overlay-placement.helper';

describe('overlayPlacement', () => {
  const viewport = { width: 1000, height: 700 };
  const place = (left: number, top: number, height = 200) =>
    overlayPlacement({ left, top, width: 80, height: 30 }, { width: 400, height, gutter: 10 }, viewport);

  it('should go below the host, from where it starts', () => {
    expect(place(50, 100)).toEqual({ side: 'bottom', left: 50, top: 140 });
  });

  it('should go above when it does not fit below', () => {
    expect([place(50, 460).side, place(50, 461)]).toEqual(['bottom', { side: 'top', left: 50, top: 251 }]);
  });

  it('should end where the host ends when it does not fit on the right, without leaving the window', () => {
    expect([600, 601, 950].map(left => place(left, 100).left)).toEqual([600, 281, 630]);
    expect([-20, 980].map(left => overlayPlacement(
      { left, top: 0, width: 30, height: 30 }, { width: 1200, height: 50, gutter: 10 }, viewport).left)).toEqual([0, 0]);
  });

  it('should go over the host when it does not fit on any side', () => {
    expect(place(50, 300, 500)).toEqual({ side: undefined, left: 50, top: 0 });
  });

  it('should stay above when it was there, while it fits', () => {
    const [size, viewport] = [{ width: 100, height: 200, gutter: 2 }, { width: 1000, height: 1000 }];
    const sideAt = (top: number, isAbove: boolean) => overlayPlacement({ left: 0, top, width: 100, height: 30 }, size, viewport, isAbove).side;
    expect([sideAt(300, false), sideAt(300, true), sideAt(100, true)]).toEqual(['bottom', 'top', 'bottom']);
  });
});
