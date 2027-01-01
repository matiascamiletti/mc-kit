import { lockPageScroll } from './scroll-lock.helper';

describe('lockPageScroll', () => {
  const { style } = document.body;

  afterEach(() => document.body.removeAttribute('style'));

  it('should give the scroll back, as it was, when nothing needs it stopped', () => {
    style.overflow = 'auto';
    style.paddingRight = '3px';
    const unlockOne = lockPageScroll(document);
    const unlockTwo = lockPageScroll(document);
    expect(style.overflow).toBe('hidden');
    unlockOne();
    unlockOne();
    expect(style.overflow).toBe('hidden');
    unlockTwo();
    expect([style.overflow, style.paddingRight]).toEqual(['auto', '3px']);
  });

  it('should not move the page when its scrollbar goes away', () => {
    style.cssText = 'height: 5000px; margin: 0';
    const width = () => document.body.clientWidth - parseFloat(getComputedStyle(document.body).paddingRight);
    const before = width();
    const unlock = lockPageScroll(document);
    expect(width()).toBe(before);
    unlock();
  });
});
