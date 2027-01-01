import { ComponentRef, createComponent, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MCTooltipPosition } from '../../entities/tooltip-position';
import { MCTooltipComponent } from './tooltip.component';

describe('MCTooltipComponent', () => {
  const COLOR = 'rgb(51, 65, 85)';
  let component: ComponentRef<MCTooltipComponent>;
  let scroller: HTMLElement;
  let host: HTMLElement;

  const tooltip = () => document.querySelector<HTMLElement>('body > mc-tooltip > [role="tooltip"]')!;
  const show = (text = 'Edit', position: MCTooltipPosition = 'right') => component.instance.show(host, text, position);
  const send = (type: string, target: EventTarget) => target.dispatchEvent(new Event(type));
  const press = (code: string) => document.dispatchEvent(new KeyboardEvent('keydown', { code }));
  const scroll = (element: Element, distance: number) => {
    element.scrollTop = distance;
    send('scroll', element === document.documentElement ? document : element);
  };

  beforeEach(() => {
    component = createComponent(MCTooltipComponent, { environmentInjector: TestBed.inject(EnvironmentInjector) });
    scroller = document.body.appendChild(document.createElement('div'));
    scroller.innerHTML = '<p><button type="button">+</button></p>';
    host = scroller.querySelector('button')!;
  });

  afterEach(() => {
    component.instance.hide();
    component.destroy();
    scroller.remove();
    document.body.removeAttribute('style');
    window.scrollTo(0, 0);
  });

  it('should show the text, which is never taken for HTML, until it is hidden', () => {
    show('<b>Edit</b>');
    expect(tooltip().textContent).toBe('<b>Edit</b>');
    component.instance.hide();
    expect(tooltip()).toBeNull();
  });

  it('should have its own look, whoever uses it', () => {
    show();
    const { backgroundColor, color, fontSize, lineHeight, padding, borderRadius, pointerEvents } = getComputedStyle(tooltip());
    expect([backgroundColor, color, fontSize, lineHeight, padding, borderRadius, pointerEvents])
      .toEqual([COLOR, 'rgb(255, 255, 255)', '12px', '18px', '6px 10px', '6px', 'none']);
  });

  it('should follow the theme of the application', () => {
    document.body.style.cssText = '--p-tooltip-background: rgb(1, 2, 3); --p-surface-0: rgb(4, 5, 6)';
    show();
    const { backgroundColor, color } = getComputedStyle(tooltip());
    expect([backgroundColor, color]).toEqual(['rgb(1, 2, 3)', 'rgb(4, 5, 6)']);
  });

  it('should not be reached by the classes that an application has for its own things', () => {
    const style = scroller.appendChild(document.createElement('style'));
    style.textContent = '.m-arrow, .border-arrow, .arrow { visibility: hidden }';
    show();
    expect([tooltip(), tooltip().lastElementChild!].map(part => getComputedStyle(part).visibility)).toEqual(['visible', 'visible']);
  });

  it('should keep the line breaks of the text and wrap the lines that are too long', () => {
    const lines = () => (tooltip().offsetHeight - 12) / 18;
    show('One\nTwo');
    expect(lines()).toBe(2);
    show('Several words. '.repeat(10));
    expect(tooltip().offsetWidth).toBeLessThanOrEqual(192);
    expect(lines()).toBeGreaterThan(3);
    show('A'.repeat(100));
    expect(tooltip().scrollWidth).toBe(192);
  });

  /** Space from the element to the tooltip and to its arrow, whether they are centered and edge of the arrow with a color. */
  const measure = (position: MCTooltipPosition) => {
    const arrowElement = tooltip().lastElementChild!;
    const [target, box, arrow] = [host, tooltip(), arrowElement].map(element => element.getBoundingClientRect());
    const isBeside = position === 'right' || position === 'left';
    const center = ({ left, top, width, height }: DOMRect) => isBeside ? top + height / 2 : left + width / 2;
    const gaps = {
      right: [box.left - target.right, box.left - arrow.right], left: [target.left - box.right, arrow.left - box.right],
      top: [target.top - box.bottom, arrow.top - box.bottom], bottom: [box.top - target.bottom, box.top - arrow.bottom],
    };
    const { borderTopColor, borderRightColor, borderBottomColor, borderLeftColor } = getComputedStyle(arrowElement);
    const colors = { top: borderTopColor, right: borderRightColor, bottom: borderBottomColor, left: borderLeftColor };
    return {
      gaps: gaps[position].map(gap => Math.round(gap)),
      isAligned: [box, arrow].map(rect => Math.abs(center(rect) - center(target)) <= 1),
      arrow: Object.entries(colors).filter(([, color]) => color === COLOR).map(([edge]) => edge),
    };
  };

  (['right', 'left', 'top', 'bottom'] as const).forEach(position => {
    it(`should be centered on the ${position} of the element, with an arrow that points at it`, () => {
      host.style.cssText = 'position: fixed; top: 100px; left: 200px';
      show('Edit', position);
      expect(measure(position)).toEqual({ gaps: [4, 0], isAligned: [true, true], arrow: [position] });
    });
  });

  it('should leave all the space of the theme, although the browser rounds the size of the arrow', () => {
    document.body.style.cssText = '--p-tooltip-gutter: 3.5px';
    host.style.cssText = 'position: fixed; top: 100px; left: 200px; width: 30px';
    show('Edit', 'right');
    expect(tooltip().getBoundingClientRect().left).toBe(233.5);
    show('Edit', 'left');
    expect(tooltip().getBoundingClientRect().left).toBe(196.5 - tooltip().offsetWidth);
  });

  it('should go to another side when there is no room, and come back', () => {
    const places: ReadonlyArray<readonly [MCTooltipPosition, string]> = [
      ['left', 'right: 0'], ['top', 'left: 0; width: 100%'], ['right', 'left: 0'],
    ];
    places.forEach(([side, css]) => {
      host.style.cssText = `position: fixed; top: 100px; ${css}`;
      show();
      expect(measure(side)).toEqual({ gaps: [4, 0], isAligned: [true, true], arrow: [side] });
    });
  });

  it('should point at the element from the edge of the window', () => {
    host.style.cssText = 'position: fixed; top: 100px; left: 0; width: 20px';
    show('A text that is wider than the element', 'bottom');
    expect(tooltip().getBoundingClientRect().left).toBe(0);
    expect(measure('bottom')).toEqual({ gaps: [4, 0], isAligned: [false, true], arrow: ['bottom'] });
  });

  it('should be next to the element when the page is scrolled', () => {
    document.body.style.cssText = 'width: 5000px; height: 5000px';
    scroller.style.cssText = 'position: absolute; top: 2000px; left: 2000px';
    window.scrollTo(1900, 1900);
    show();
    expect(measure('right')).toEqual({ gaps: [4, 0], isAligned: [true, true], arrow: ['right'] });
  });

  it('should be above the dialog that contains the element', () => {
    scroller.style.cssText = 'position: relative; z-index: 5000';
    show();
    expect(tooltip().style.zIndex).toBe('5001');
  });

  it('should go away on Escape, on resize and when what contains the element is scrolled', () => {
    scroller.style.cssText = 'height: 20px; overflow: auto';
    [() => press('Escape'), () => send('resize', window), () => scroll(scroller, 10)].forEach(close => {
      show();
      expect(tooltip()).not.toBeNull();
      close();
      expect(tooltip()).toBeNull();
    });
  });

  it('should stay when the page is scrolled, because it moves with it, and with any other key', () => {
    document.body.style.height = '5000px';
    show();
    scroll(document.documentElement, 100);
    press('KeyE');
    expect(tooltip()).not.toBeNull();
  });

  it('should go away when the page is scrolled and the element stays where it is', () => {
    document.body.style.height = '5000px';
    host.style.cssText = 'position: fixed; top: 100px; left: 100px';
    show();
    scroll(document.documentElement, 100);
    expect(tooltip()).toBeNull();
  });

  it('should stop listening to the page when it goes away', () => {
    const signals: Array<AbortSignal | undefined> = [];
    [document, window].forEach((target: EventTarget) => spyOn(target, 'addEventListener').and.callFake((_type, _listener, options) => {
      signals.push((options as AddEventListenerOptions).signal);
    }));
    show();
    show('Remove');
    component.instance.hide();
    expect(signals.map(signal => signal?.aborted)).toEqual([true, true, true, true, true, true]);
  });
});
