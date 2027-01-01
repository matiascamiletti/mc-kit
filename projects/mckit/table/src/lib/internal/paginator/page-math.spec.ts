import { pageCount, pageIndex, pageLinks } from './page-math';

describe('page math', () => {
  it('should compute the page count and index', () => {
    expect(pageCount(230, 10)).toBe(23);
    expect(pageCount(0, 10)).toBe(0);
    expect(pageIndex(40, 20)).toBe(2);
  });

  it('should keep the current page centered and clamp at both ends', () => {
    expect(pageLinks(0, 23)).toEqual([1, 2, 3, 4, 5]);
    expect(pageLinks(4, 23)).toEqual([3, 4, 5, 6, 7]);
    expect(pageLinks(22, 23)).toEqual([19, 20, 21, 22, 23]);
  });

  it('should print only the existing pages', () => {
    expect(pageLinks(1, 3)).toEqual([1, 2, 3]);
    expect(pageLinks(0, 0)).toEqual([]);
    expect(pageLinks(NaN, NaN)).toEqual([]);
  });
});
