import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCColumn } from '@mckit/core';
import { MCColumnsChangeEvent } from '../../entities/columns-change-event';
import { ColumnsSelect } from './columns-select.component';

const TITLES = ['ID', 'Name', 'Email', 'Status', 'Created at', 'Role', 'Company', 'City', 'Country', 'Notes'];
const COLUMNS: readonly MCColumn[] = TITLES.map((title, index) => ({ field: `f${index}`, title }));
const pick = (...indexes: number[]) => indexes.map(index => COLUMNS[index]);

/** The list goes in the body, on its own. */
const findOverlay = () => document.querySelector<HTMLElement>('body > :has(> div > [role="listbox"])');

const createSelect = (): ComponentFixture<ColumnsSelect> => {
  const fixture = TestBed.createComponent(ColumnsSelect, { inferTagName: true });
  fixture.componentRef.setInput('options', COLUMNS);
  fixture.componentRef.setInput('placeholder', 'Columns');
  fixture.componentRef.setInput('selected', pick(0, 1));
  return fixture;
};

describe('ColumnsSelect', () => {
  let fixture: ComponentFixture<ColumnsSelect>;
  let host: HTMLElement;
  let emitted: MCColumnsChangeEvent[];

  const overlay = findOverlay;
  const inOverlay = (selector: string) => Array.from(overlay()?.querySelectorAll<HTMLElement>(selector) ?? []);
  const combobox = () => host.querySelector<HTMLElement>('[role="combobox"]')!;
  const options = () => inOverlay('[role="option"]');
  const selectAll = () => overlay()!.querySelector<HTMLInputElement>('input')!;
  const active = () => options().findIndex(({ id }) => id === combobox().getAttribute('aria-activedescendant'));
  const checked = () => options().flatMap((option, index) => option.getAttribute('aria-selected') === 'true' ? [index] : []);
  const values = () => emitted.map(({ value }) => value!.map(column => COLUMNS.findIndex(({ field }) => field === column.field)));
  const press = (code: string, init: KeyboardEventInit = {}, target: HTMLElement = combobox()) => {
    const event = new KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  const click = (element: HTMLElement) => {
    element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    element.click();
    fixture.detectChanges();
  };
  const select = (...indexes: number[]) => {
    fixture.componentRef.setInput('selected', pick(...indexes));
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = createSelect();
    host = fixture.nativeElement;
    emitted = [];
    fixture.componentInstance.columnsChange.subscribe(event => emitted.push(event));
    fixture.detectChanges();
  });

  describe('field', () => {
    it('should show the selected columns and describe itself', () => {
      expect(combobox().textContent).toBe('ID, Name');
      expect(combobox().getAttribute('aria-label')).toBe('Columns');
      expect(combobox().getAttribute('aria-expanded')).toBe('false');
      expect(overlay()).toBeNull();
    });

    it('should show the placeholder when no column is selected', () => {
      select();
      expect(combobox().textContent).toBe('Columns');
      expect(getComputedStyle(combobox()).color).toBe('rgb(100, 116, 139)');
    });

    it('should open and close the list with a click, keeping the focus', () => {
      click(host);
      expect(overlay()).not.toBeNull();
      expect(document.activeElement).toBe(combobox());
      expect(combobox().getAttribute('aria-controls')).toBe(inOverlay('[role="listbox"]')[0].id);
      expect(combobox().getAttribute('aria-expanded')).toBe('true');
      click(host);
      expect(overlay()).toBeNull();
    });
  });

  describe('list', () => {
    it('should show every column and mark the selected ones, even when they are copies', () => {
      fixture.componentRef.setInput('selected', pick(1, 3).map(column => ({ ...column })));
      click(host);
      expect(options().map(option => option.textContent!.trim())).toEqual(TITLES);
      expect(checked()).toEqual([1, 3]);
      expect(options().flatMap((option, index) => option.querySelector('svg') ? [index] : [])).toEqual([1, 3]);
      expect(active()).toBe(1);
    });

    it('should add columns at the end, take them out and stay open', () => {
      click(host);
      click(options()[4]);
      click(options()[0]);
      expect(values()).toEqual([[0, 1, 4], [1, 4]]);
      expect(emitted[0].itemValue).toBe(COLUMNS[4]);
      expect(emitted[0].originalEvent.type).toBe('click');
      expect(checked()).toEqual([1, 4]);
      expect(document.activeElement).toBe(combobox());
    });

    it('should keep every change when there are several before the next check', () => {
      click(host);
      options()[2].click();
      options()[3].click();
      expect(values()).toEqual([[0, 1, 2], [0, 1, 2, 3]]);
    });

    it('should select every column in their order, and none of them', () => {
      select(3);
      click(host);
      expect(selectAll().getAttribute('aria-label')).toBe('All items unselected');
      click(selectAll());
      expect(selectAll().getAttribute('aria-label')).toBe('All items selected');
      expect(selectAll().checked).toBeTrue();
      click(selectAll());
      expect(values()).toEqual([COLUMNS.map((_, index) => index), []]);
      expect(emitted[0].itemValue).toBeUndefined();
    });

    it('should activate the column under the pointer', () => {
      click(host);
      options()[2].dispatchEvent(new MouseEvent('mouseenter'));
      fixture.detectChanges();
      expect(active()).toBe(2);
    });

    it('should say that there are no columns', () => {
      fixture.componentRef.setInput('options', []);
      select();
      press('Enter');
      expect(options().map(option => option.textContent!.trim())).toEqual(['No results found']);
      press('ArrowDown');
      press('Enter');
      click(selectAll());
      expect(selectAll().checked).toBeFalse();
      expect(values()).toEqual([[]]);
    });

    it('should not point to a column that is no longer there', () => {
      press('Enter');
      press('End');
      fixture.componentRef.setInput('options', COLUMNS.slice(0, 3));
      fixture.detectChanges();
      expect(combobox().getAttribute('aria-activedescendant')).toBeNull();
      press('ArrowUp');
      expect(active()).toBe(2);
    });

    it('should show the selection that comes from outside', () => {
      click(host);
      select(5);
      expect(checked()).toEqual([5]);
      expect(combobox().textContent).toBe('Role');
    });
  });

  describe('styles', () => {
    const styleOf = (element: Element, ...names: string[]) => names.map(name => getComputedStyle(element).getPropertyValue(name));
    const box = (index: number) => options()[index].querySelector('svg')?.parentElement ?? options()[index].querySelector('span')!;

    it('should not need the ones of the application', () => {
      const field = combobox().parentElement!;
      expect(styleOf(field, 'display', 'border', 'border-radius')).toEqual(['flex', '1px solid rgb(203, 213, 225)', '6px']);
      click(host);
      expect(styleOf(overlay()!, 'position', 'border', 'background-color')).toEqual(['absolute', '1px solid rgb(226, 232, 240)', 'rgb(255, 255, 255)']);
      expect(options().map(option => styleOf(option, 'background-color')[0]).slice(0, 3)).toEqual(Array(3).fill('rgba(0, 0, 0, 0)'));
      expect([combobox(), options()[0]].flatMap(element => styleOf(element, 'line-height'))).toEqual(['21px', '21px']);
      expect([box(0), box(2)].map(element => styleOf(element, 'width', 'background-color')))
        .toEqual([['18px', 'rgb(16, 185, 129)'], ['18px', 'rgb(255, 255, 255)']]);
    });

    it('should not be reached by the classes that an application has for its own things', () => {
      const style = document.createElement('style');
      style.textContent = `
        .rounded-field, .border-field-border, .bg-field, .shadow-field, .px-field-x, .py-field-y, .text-field-size, .font-field, .text-field-text,
        .text-field-placeholder, .w-field-arrow, .text-field-icon, .size-icon, .rounded-overlay, .border-overlay-border, .bg-overlay, .text-overlay-text, .shadow-overlay,
        .mt-gutter, .-mt-gutter, .p-header-padding, .max-h-list-height, .gap-list-gap, .p-list-padding, .gap-option-gap, .rounded-option,
        .p-option-padding, .text-option-size, .text-option-text, .size-check, .rounded-check, .shadow-check, .border-check-border, .bg-check,
        .border-checked-border, .bg-checked, .text-checked-text, .size-check-icon, .p-empty-padding { visibility: hidden }`;
      host.append(style);
      const hidden = () => [host, overlay()!].flatMap(element => Array.from(element.querySelectorAll('div, ul, li, span, svg')))
        .filter(part => styleOf(part, 'visibility')[0] !== 'visible');
      click(host);
      expect(hidden()).toEqual([]);

      fixture.componentRef.setInput('options', []);
      select();
      expect(options().length).toBe(1);
      expect(hidden()).toEqual([]);
    });

    it('should highlight the active column, unless it is selected', () => {
      click(host);
      press('End');
      expect(styleOf(options()[9], 'background-color')).toEqual(['rgb(241, 245, 249)']);
      select(9);
      expect(styleOf(options()[9], 'background-color')).toEqual(['rgba(0, 0, 0, 0)']);
    });

    it('should follow the theme of the application', () => {
      const theme = document.head.appendChild(document.createElement('style'));
      theme.textContent = ':root { --p-form-field-border-radius: 3px; --p-multiselect-option-selected-focus-background: rgb(1, 2, 3); }';
      expect(styleOf(combobox().parentElement!, 'border-radius')).toEqual(['3px']);
      click(host);
      expect(styleOf(options()[0], 'background-color')).toEqual(['rgb(1, 2, 3)']);
      theme.remove();
    });
  });

  describe('keyboard', () => {
    it('should open at the first selected column, or at the last one when it goes backwards', () => {
      select(2, 5);
      ['ArrowDown', 'Enter', 'Space'].forEach(code => {
        press(code);
        expect(active()).toBe(2);
        press('Escape');
      });
      press('ArrowUp');
      expect(active()).toBe(5);
      press('Escape');
      select();
      press('ArrowUp');
      expect(active()).toBe(9);
      press('Escape');
      press('ArrowDown');
      expect(active()).toBe(0);
    });

    it('should move without going around and toggle the active column', () => {
      press('ArrowDown');
      press('ArrowUp');
      expect(active()).toBe(0);
      ['ArrowDown', 'ArrowDown'].forEach(code => press(code));
      press('Space');
      press('End');
      press('ArrowDown');
      expect(active()).toBe(9);
      press('Enter');
      press('Home');
      press('NumpadEnter');
      expect(values()).toEqual([[0, 1, 2], [0, 1, 2, 9], [1, 2, 9]]);
      expect(emitted.map(({ itemValue }) => itemValue)).toEqual(pick(2, 9, 0));
    });

    it('should find columns by typing, from the active one on', () => {
      jasmine.clock().withMock(() => {
        press('KeyC', { key: 'c' });
        expect(active()).toBe(4);
        jasmine.clock().tick(501);
        press('End');
        press('KeyC', { key: 'C', shiftKey: true });
        expect(active()).toBe(4);
        press('KeyI', { key: 'i' });
        expect(active()).toBe(7);
      });
      expect(emitted).toEqual([]);
    });

    it('should show the active column, and scroll with the page keys', () => {
      click(host);
      const scroller = inOverlay('[role="listbox"]')[0].parentElement!;
      expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);
      press('End');
      expect(scroller.scrollTop).toBeGreaterThan(0);
      press('Home');
      expect(scroller.scrollTop).toBeLessThan(5);
      expect(press('PageDown').defaultPrevented).toBeTrue();
      expect(scroller.scrollTop).toBeGreaterThan(0);
      expect(active()).toBe(0);
      press('PageUp');
      expect(scroller.scrollTop).toBeLessThan(5);
    });

    it('should add the columns it goes through with the Shift key', () => {
      select(0);
      press('ArrowDown');
      ['ArrowDown', 'ArrowDown'].forEach(code => press(code));
      press('ArrowDown', { shiftKey: true });
      press('ArrowUp', { shiftKey: true });
      expect(values()).toEqual([[0, 2, 3]]);
      press('End', { shiftKey: true });
      expect(values().length).toBe(1);
      ['ArrowUp', 'ArrowUp'].forEach(code => press(code));
      press('End', { shiftKey: true, ctrlKey: true });
      expect(values()[1]).toEqual([0, 2, 3, 7, 8, 9]);
    });

    it('should add the columns from the closest selected one with Shift and Space', () => {
      select(0, 1);
      press('ArrowDown');
      ['ArrowDown', 'ArrowDown', 'ArrowDown'].forEach(code => press(code));
      press('Space', { shiftKey: true });
      expect(values()).toEqual([[0, 1, 2, 3]]);
    });

    it('should add every column with Ctrl or Cmd and A, only when the list is open', () => {
      expect(press('KeyA', { key: 'a', ctrlKey: true }).defaultPrevented).toBeFalse();
      press('Enter');
      expect(press('KeyA', { key: 'a', metaKey: true }).defaultPrevented).toBeTrue();
      expect(values()).toEqual([[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]]);
    });

    it('should not notify when nothing changes', () => {
      select(0, 1, 2);
      press('ArrowDown');
      press('ArrowDown', { shiftKey: true });
      expect(emitted).toEqual([]);
    });

    it('should go with Tab from the field to the header and back', () => {
      expect(press('Tab').defaultPrevented).toBeFalse();
      press('Enter');
      expect(press('Tab').defaultPrevented).toBeTrue();
      expect(document.activeElement).toBe(selectAll());
      expect(press('Tab', {}, selectAll()).defaultPrevented).toBeTrue();
      expect(document.activeElement).toBe(combobox());
      expect(overlay()).not.toBeNull();
    });

    it('should close with Escape, also from the header, and with Alt + ArrowUp', () => {
      press('Enter');
      press('Tab');
      press('Escape', {}, selectAll());
      expect(overlay()).toBeNull();
      expect(document.activeElement).toBe(combobox());
      press('Enter');
      press('Escape');
      expect(overlay()).toBeNull();
      press('Enter');
      press('ArrowUp', { altKey: true });
      expect(overlay()).toBeNull();
      expect(emitted).toEqual([]);
    });
  });

  describe('page', () => {
    it('should close when the user does something else', () => {
      let now = performance.now();
      spyOn(performance, 'now').and.callFake(() => now);
      const scroll = () => {
        now += 300;
        host.parentElement!.dispatchEvent(new Event('scroll'));
      };
      [() => document.body.click(), scroll].forEach(close => {
        click(host);
        expect(overlay()).not.toBeNull();
        close();
        fixture.detectChanges();
        expect(overlay()).toBeNull();
      });
    });

    it('should keep the clicks on the list away from the panels that contain the field', () => {
      const clicked: Array<EventTarget | null> = [];
      const listener = ({ target }: Event) => { clicked.push(target); };
      click(host);
      document.addEventListener('click', listener);
      [overlay()!, selectAll(), ...options()].forEach(click);
      document.removeEventListener('click', listener);
      expect(clicked).toEqual([]);
      expect(emitted.length).toBe(COLUMNS.length + 1);
      expect(overlay()).not.toBeNull();
    });

    it('should place the list under the field, in the coordinates of the page and above its dialog', () => {
      const dialog = document.body.appendChild(document.createElement('div'));
      dialog.style.cssText = 'position: absolute; top: 40px; left: 30px; z-index: 4000';
      dialog.append(host);
      click(host);
      const field = host.getBoundingClientRect();
      expect(overlay()!.offsetTop).toBeCloseTo(field.top + host.offsetHeight + window.scrollY + 2, -0.5);
      expect(overlay()!.offsetLeft).toBeCloseTo(field.left + window.scrollX, -0.5);
      expect(overlay()!.style.minWidth).toBe(`${host.offsetWidth}px`);
      expect(getComputedStyle(overlay()!).zIndex).toBe('4001');
      dialog.remove();
    });

    it('should take the list away when it is destroyed', () => {
      click(host);
      fixture.destroy();
      expect(overlay()).toBeNull();
    });
  });
});

describe('ColumnsSelect in applications with animations', () => {
  it('should take the list away when it is destroyed while it is closing', () => {
    TestBed.configureTestingModule({ animationsEnabled: true });
    const fixture = createSelect();
    const toggle = () => {
      fixture.nativeElement.click();
      fixture.detectChanges();
    };
    fixture.detectChanges();
    toggle();
    toggle();
    expect(findOverlay()).not.toBeNull();
    fixture.destroy();
    expect(findOverlay()).toBeNull();
  });
});
