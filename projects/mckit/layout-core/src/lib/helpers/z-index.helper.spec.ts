import { zIndexAbove } from './z-index.helper';

describe('zIndexAbove', () => {
  let page: HTMLElement;

  beforeEach(() => { page = document.body.appendChild(document.createElement('div')); });
  afterEach(() => page.remove());

  it('should be the minimum unless something that contains the element is above it', () => {
    page.innerHTML = '<div style="position: relative; z-index: 20"><p style="position: relative"><i></i></p></div>';
    const element = page.querySelector('i')!;
    expect(zIndexAbove(element, 100)).toBe(100);
    expect(zIndexAbove(element, 20)).toBe(21);
    page.style.cssText = 'position: relative; z-index: 300';
    expect(zIndexAbove(element, 100)).toBe(301);
  });
});
