import { reveal } from './reveal';

describe('reveal', () => {
  let container: HTMLElement;
  const row = (index: number) => container.children[index] as HTMLElement;

  beforeEach(() => {
    container = document.body.appendChild(document.createElement('div'));
    container.style.cssText = 'height: 50px; overflow: auto';
    container.innerHTML = '<div style="height: 20px"></div>'.repeat(10);
  });
  afterEach(() => container.remove());

  it('should scroll down or up just enough', () => {
    reveal(container, row(3));
    expect(container.scrollTop).toBe(30);
    reveal(container, row(0));
    expect(container.scrollTop).toBe(0);
  });

  it('should not move when the element is already visible', () => {
    container.scrollTop = 30;
    reveal(container, row(2));
    expect(container.scrollTop).toBe(30);
  });
});
