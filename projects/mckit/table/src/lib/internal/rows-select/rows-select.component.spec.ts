import { provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RowsSelect } from './rows-select.component';

const createSelect = (): ComponentFixture<RowsSelect> => {
  const fixture = TestBed.createComponent(RowsSelect);
  fixture.componentRef.setInput('options', [5, 10, 20, 50]);
  fixture.componentRef.setInput('value', 10);
  fixture.componentRef.setInput('label', 'Rows per page');
  return fixture;
};

const wrap = (element: HTMLElement): HTMLElement => {
  const wrapper = document.createElement('div');
  element.replaceWith(wrapper);
  wrapper.append(element);
  return wrapper;
};

describe('RowsSelect', () => {
  let fixture: ComponentFixture<RowsSelect>;
  let host: HTMLElement;
  let emitted: number[];

  const combobox = () => host.querySelector<HTMLElement>('[role="combobox"]')!;
  const options = () => Array.from(host.querySelectorAll<HTMLElement>('[role="option"]'));
  const activeOption = () => host.querySelector('.p-select-option.p-focus')?.textContent?.trim();
  const isOpen = () => combobox().getAttribute('aria-expanded') === 'true';
  const press = (code: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true, ...init });
    combobox().dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  const click = (element: HTMLElement) => {
    element.click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = createSelect();
    host = fixture.nativeElement;
    emitted = [];
    fixture.componentInstance.valueChange.subscribe(value => emitted.push(value));
    fixture.detectChanges();
  });

  it('should show the value and describe itself', () => {
    expect(combobox().textContent).toBe('10');
    expect(combobox().getAttribute('aria-label')).toBe('Rows per page');
    expect(combobox().getAttribute('aria-controls')).toBeNull();
    expect(options()).toEqual([]);
  });

  it('should open with the current option active and choose another one', () => {
    click(host);
    expect(isOpen()).toBeTrue();
    expect(activeOption()).toBe('10');
    expect(combobox().getAttribute('aria-activedescendant')).toBe(options()[1].id);
    click(options()[2]);
    expect(emitted).toEqual([20]);
    expect(isOpen()).toBeFalse();
    expect(document.activeElement).toBe(combobox());
  });

  it('should not emit when the current option is chosen again', () => {
    click(host);
    click(options()[1]);
    expect(emitted).toEqual([]);
    expect(isOpen()).toBeFalse();
  });

  it('should activate the option under the pointer', () => {
    click(host);
    options()[3].dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(activeOption()).toBe('50');
  });

  it('should close on a second click, on outside clicks, on scroll and on resize', () => {
    const closers: Array<() => void> = [
      () => host.click(),
      () => document.body.click(),
      () => document.dispatchEvent(new Event('scroll')),
    ];
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (!isTouch) closers.push(() => window.dispatchEvent(new Event('resize')));

    closers.forEach(close => {
      click(host);
      expect(isOpen()).toBeTrue();
      close();
      fixture.detectChanges();
      expect(isOpen()).toBeFalse();
    });
  });

  it('should ignore the scroll of unrelated elements', () => {
    const other = document.body.appendChild(document.createElement('div'));
    click(host);
    other.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(isOpen()).toBeTrue();
    other.remove();
  });

  it('should move with the arrow keys within the limits', () => {
    ['ArrowDown', 'ArrowDown'].forEach(code => press(code));
    expect(activeOption()).toBe('20');
    ['ArrowDown', 'ArrowDown', 'ArrowDown'].forEach(code => press(code));
    expect(activeOption()).toBe('50');
    press('Home');
    press('ArrowUp');
    expect(activeOption()).toBe('5');
    press('End');
    expect(activeOption()).toBe('50');
    expect(press('PageDown').defaultPrevented).toBeTrue();
  });

  it('should confirm with Enter, Space, Alt + ArrowUp and Tab', () => {
    [['Enter', {}], ['Space', {}], ['ArrowUp', { altKey: true }], ['Tab', {}]].forEach(([code, init]) => {
      press('End');
      press(code as string, init as KeyboardEventInit);
      expect(isOpen()).toBeFalse();
    });
    expect(emitted).toEqual([50, 50, 50, 50]);
  });

  it('should open with Enter and leave Tab alone while closed', () => {
    expect(press('Tab').defaultPrevented).toBeFalse();
    expect(isOpen()).toBeFalse();
    press('Enter');
    expect(isOpen()).toBeTrue();
  });

  it('should close with Escape without choosing', () => {
    press('Enter');
    press('Escape');
    expect(isOpen()).toBeFalse();
    expect(emitted).toEqual([]);
  });

  it('should only let the keys it does not need reach the elements around', () => {
    const reached: string[] = [];
    const wrapper = wrap(host);
    wrapper.addEventListener('keydown', event => reached.push(event.code));
    ['Escape', 'Enter', 'ArrowDown', 'ArrowUp', 'Escape', 'Space', 'Home', 'End', 'Enter', 'Tab'].forEach(code => press(code));
    // The first Escape finds the list closed; the last Enter chooses an option instead of opening the list.
    expect(reached).toEqual(['Escape', 'Home', 'End', 'Enter', 'Tab']);
    wrapper.remove();
  });

  it('should open inside the overlay of another component', () => {
    const wrapper = wrap(host);
    wrapper.classList.add('p-overlay');
    click(combobox());
    expect(isOpen()).toBeTrue();
    wrapper.remove();
  });

  it('should find options by typing, starting over after a pause', () => {
    jasmine.clock().withMock(() => {
      press('Digit2', { key: '2' });
      expect(activeOption()).toBe('20');
      jasmine.clock().tick(501);
      press('Digit5', { key: '5' });
      expect(activeOption()).toBe('5');
      press('Digit0', { key: '0' });
      expect(activeOption()).toBe('50');
      press('KeyC', { key: 'c', ctrlKey: true });
      expect(activeOption()).toBe('50');
    });
  });

  it('should have no active option when the value is not in the list', () => {
    fixture.componentRef.setInput('value', 15);
    fixture.detectChanges();
    press('Enter');
    expect(combobox().textContent).toBe('15');
    expect(activeOption()).toBeUndefined();
    press('Enter');
    expect(emitted).toEqual([]);
    press('ArrowDown');
    press('ArrowDown');
    expect(activeOption()).toBe('5');
  });

  it('should not react while disabled', () => {
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    click(host);
    press('Enter');
    expect(isOpen()).toBeFalse();
    expect(combobox().tabIndex).toBe(-1);
  });

  it('should stop listening when it is destroyed', () => {
    click(host);
    fixture.destroy();
    const contains = spyOn(host, 'contains').and.callThrough();
    document.body.click();
    expect(contains).not.toHaveBeenCalled();
  });
});

describe('RowsSelect in applications that check for changes after every listener', () => {
  it('should stay closed after choosing an option', () => {
    TestBed.configureTestingModule({ providers: [provideZoneChangeDetection({ eventCoalescing: false })] });
    const fixture = createSelect();
    const host: HTMLElement = fixture.nativeElement;
    fixture.autoDetectChanges();
    // Otherwise the click would reach the document, which closes the list anyway.
    const wrapper = wrap(host);
    wrapper.addEventListener('click', event => event.stopPropagation());

    host.click();
    host.querySelectorAll<HTMLElement>('[role="option"]')[2].click();
    expect(host.querySelector('[role="listbox"]')).toBeNull();
    wrapper.remove();
  });
});
