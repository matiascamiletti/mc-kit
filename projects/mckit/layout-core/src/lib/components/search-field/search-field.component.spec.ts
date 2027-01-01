import { Component, viewChild } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { StorageMap } from '@ngx-pwa/local-storage';
import { of } from 'rxjs';
import { MCSearchField } from './search-field.component';

@Component({ imports: [MCSearchField], template: '<mc-search-field placeholder="Find a user" (onSearch)="searches.push($event)" />' })
class Page {
  readonly field = viewChild.required(MCSearchField);
  readonly searches: string[] = [];
}

describe('MCSearchField', () => {
  let component: MCSearchField;
  let fixture: ComponentFixture<MCSearchField>;
  let mockStorageMap: jasmine.SpyObj<StorageMap>;

  beforeEach(async () => {
    mockStorageMap = jasmine.createSpyObj<StorageMap>('StorageMap', ['get', 'set']);
    mockStorageMap.get.and.returnValue(of('saved-query'));
    mockStorageMap.set.and.returnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [MCSearchField],
      providers: [
        { provide: StorageMap, useValue: mockStorageMap }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MCSearchField);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should not access storage when key is undefined', () => {
    fixture.detectChanges();
    expect(mockStorageMap.get).not.toHaveBeenCalled();

    component.saveStorage('query');
    expect(mockStorageMap.set).not.toHaveBeenCalled();
  });

  it('should load from storage on init when key is set and hasStorage is true', () => {
    fixture.componentRef.setInput('key', 'users');
    fixture.detectChanges();

    expect(component.getKey()).toBe('users_search');
    expect(mockStorageMap.get as jasmine.Spy).toHaveBeenCalledWith('users_search');
    expect(component.input.value).toBe('saved-query');
  });

  it('should debounce input changes, emit onSearch, set loading/active signals, and save to storage', fakeAsync(() => {
    fixture.componentRef.setInput('key', 'orders');
    mockStorageMap.get.and.returnValue(of(''));
    fixture.detectChanges();
    tick(300);

    const searchSpy = spyOn(component.onSearch, 'emit');

    component.input.setValue('laptop');
    tick(300);

    expect(component.isLoading()).toBeTrue();
    expect(component.inputActive()).toBeTrue();
    expect(searchSpy).toHaveBeenCalledWith('laptop');
    expect(mockStorageMap.set).toHaveBeenCalledWith('orders_search', 'laptop');

    component.stopLoading();
    expect(component.isLoading()).toBeFalse();
  }));

  it('should not save or load storage when hasStorage is false', () => {
    fixture.componentRef.setInput('key', 'orders');
    fixture.componentRef.setInput('hasStorage', false);
    fixture.detectChanges();

    expect(mockStorageMap.get).not.toHaveBeenCalled();
    component.saveStorage('test');
    expect(mockStorageMap.set).not.toHaveBeenCalled();
  });

  it('should unsubscribe on destroy', () => {
    fixture.detectChanges();
    const unsubSpy = spyOn(component.inputSubscription!, 'unsubscribe');
    component.ngOnDestroy();
    expect(unsubSpy).toHaveBeenCalled();
  });

  describe('on a page', () => {
    let page: ComponentFixture<Page>;
    let element: HTMLElement;
    let input: HTMLInputElement;
    let appStyles: HTMLStyleElement;

    const icons = () => Array.from(element.querySelectorAll('.pi'));
    const box = (target: Element) => target.getBoundingClientRect();
    const styles = (target: Element, ...names: string[]) => names.map(name => getComputedStyle(target).getPropertyValue(name));
    const type = (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event('input'));
    };
    /** Searches, as when the user types and waits. With `loading`, the results have not arrived yet. */
    const search = (text: string, { loading = false } = {}) => {
      type(text);
      tick(300);
      if (!loading) page.componentInstance.field().stopLoading();
      page.detectChanges();
    };

    beforeEach(() => {
      page = TestBed.createComponent(Page);
      element = page.nativeElement.querySelector('mc-search-field');
      element.style.setProperty('--p-inputtext-transition-duration', '0s');
      page.detectChanges();
      input = element.querySelector('input')!;
      // The styles of an application come before those of the components. They bring the font of the icons: here, squares.
      appStyles = document.createElement('style');
      appStyles.textContent = '.pi::before { content: ""; display: block; width: 1em; height: 1em }';
      document.head.prepend(appStyles);
    });

    afterEach(() => appStyles.remove());

    it('should search what the user types, once they stop', fakeAsync(() => {
      expect([input.type, input.placeholder]).toEqual(['text', 'Find a user']);
      type('lap');
      tick(299);
      type('laptop');
      tick(299);
      expect(page.componentInstance.searches).toEqual([]);
      tick(1);
      expect(page.componentInstance.searches).toEqual(['laptop']);
    }));

    it('should turn its icon into a spinner until the results arrive, without moving anything', fakeAsync(() => {
      const shown = () => icons().map(icon => [...icon.classList].filter(name => name.startsWith('pi-')).join(' '));
      const places = () => [input, ...icons()].map(box).map(({ x, y, width, height }) => [x, y, width, height]);
      const atRest = places();
      expect([shown(), styles(input, 'padding-left', 'padding-right')]).toEqual([['pi-search'], ['34px', '10px']]);

      search('laptop', { loading: true });
      expect(shown()).toEqual(['pi-spin pi-spinner']);
      expect(places()).toEqual(atRest);
      expect(icons()[0].getAttribute('aria-hidden')).toBe('true');

      page.componentInstance.field().stopLoading();
      page.detectChanges();
      expect(shown()).toEqual(['pi-search']);
      expect(places()).toEqual(atRest);
    }));

    it('should have its icon inside of the field, that takes the clicks on it', () => {
      element.style.cssText += 'position: fixed; top: 50px; left: 50px';
      const icon = box(icons()[0]);
      const field = box(input);
      expect(Math.round(icon.left - field.left)).toBe(10);
      expect(icon.top + icon.height / 2 - field.top).toBe(field.height / 2);
      expect(document.elementFromPoint(icon.x + 7, icon.y + 7)).toBe(input);
    });

    it('should have its icon above the field, but under what the application shows over the page', () => {
      appStyles.append('.mc-search-field-container input { position: relative } .pi { pointer-events: auto !important }');
      element.scrollIntoView();
      const { x, y } = box(icons()[0]);
      const onTop = () => document.elementFromPoint(x + 7, y + 7);
      expect(onTop()).toBe(icons()[0]);

      const loadingLayer = document.createElement('div');
      loadingLayer.style.cssText = 'position: fixed; inset: 0';
      document.body.append(loadingLayer);
      expect(onTop()).toBe(loadingLayer);
      loadingLayer.remove();
    });

    it('should look the same in every application, whatever its styles are', () => {
      element.style.cssText += 'font: italic 700 30px/3 monospace; font-feature-settings: "tnum"; color: rgb(9, 9, 9)';
      expect(styles(input, 'font-family', 'font-feature-settings', 'font-size', 'font-weight', 'line-height'))
        .toEqual(['monospace', '"tnum"', '14px', '400', '21px']);
      expect(styles(input, 'color', 'background-color', 'border', 'border-radius', 'padding-top', 'padding-bottom', 'appearance'))
        .toEqual(['rgb(51, 65, 85)', 'rgb(255, 255, 255)', '1px solid rgb(203, 213, 225)', '6px', '6px', '6px', 'none']);
      expect(styles(input, 'box-shadow')[0]).toContain('rgba(18, 18, 23, 0.05) 0px 1px 2px 0px');
      expect(getComputedStyle(input, '::placeholder').color).toBe('rgb(100, 116, 139)');
      expect(styles(icons()[0], 'color', 'width', 'height', 'font-size', 'line-height')).toEqual(['rgb(148, 163, 184)', '14px', '14px', '14px', '14px']);
    });

    it('should show with its colors that there is a search, that it has the focus or that it is disabled', fakeAsync(() => {
      element.style.setProperty('--p-primary-color', 'rgb(1, 1, 1)');
      element.style.setProperty('--p-inputtext-focus-border-color', 'rgb(2, 2, 2)');
      element.style.setProperty('--p-inputtext-focus-ring-style', 'solid');
      element.style.setProperty('--p-inputtext-focus-ring-width', '3px');
      const border = () => styles(input, 'border-color')[0];
      search('laptop');
      expect(border()).toBe('rgb(1, 1, 1)');
      expect(input).toHaveClass('ng-primary');
      input.focus();
      expect([border(), ...styles(input, 'box-shadow', 'outline-style', 'outline-width')]).toEqual(['rgb(2, 2, 2)', 'none', 'solid', '3px']);
      input.blur();
      search('');
      expect(border()).toBe('rgb(203, 213, 225)');
      expect(input).not.toHaveClass('ng-primary');

      // Safari on iOS makes the disabled fields paler.
      appStyles.append('input:disabled { opacity: 0.4 }');
      page.componentInstance.field().input.disable();
      expect(input.disabled).toBeTrue();
      expect(styles(input, 'color', 'background-color', 'opacity')).toEqual(['rgb(100, 116, 139)', 'rgb(226, 232, 240)', '1']);
      tick(300);
    }));

    it('should follow the theme of the application, in general and just for the text fields', () => {
      element.style.setProperty('--p-form-field-background', 'rgb(1, 2, 3)');
      element.style.setProperty('--p-form-field-border-color', 'rgb(4, 5, 6)');
      element.style.setProperty('--p-form-field-font-weight', '600');
      element.style.setProperty('--p-icon-size', '20px');
      expect(styles(input, 'background-color', 'border-color', 'font-weight', 'padding-left')).toEqual(['rgb(1, 2, 3)', 'rgb(4, 5, 6)', '600', '40px']);
      expect(styles(icons()[0], 'width')).toEqual(['20px']);

      element.style.setProperty('--p-inputtext-background', 'rgb(7, 8, 9)');
      element.style.setProperty('--p-inputtext-padding-y', '1px');
      expect(styles(input, 'background-color', 'padding-top')).toEqual(['rgb(7, 8, 9)', '1px']);
    });

    it('should not be reached by the classes that an application has for its own things', fakeAsync(() => {
      appStyles.append(`.icon-room, .rounded-field, .border-field-border, .bg-field, .py-field-y, .pe-field-x, .font-inherit, .text-field-size, .font-field,
        .text-field-text, .field-shadow, .border-active, .start-icon-x, .-mt-half-icon, .text-icon-size, .text-field-icon { visibility: hidden }`);
      search('laptop');
      expect([input, icons()[0]].map(part => styles(part, 'visibility')[0])).toEqual(['visible', 'visible']);
    }));

    it('should let the application change it, but not lose the room of the icon nor the colors of its states', fakeAsync(() => {
      element.classList.add('page');
      element.style.setProperty('--p-inputtext-focus-border-color', 'rgb(2, 2, 2)');
      appStyles.append(`
        input { box-sizing: border-box; width: 150px; background: red }
        .mc-search-field-container input { border-radius: 9px; color: rgb(4, 5, 6) }
        .page .mc-search-field-container input { padding: 1px 2px; border: 3px solid rgb(1, 2, 3) }`);
      expect(box(input).width).toBe(150);
      expect(styles(input, 'background-color', 'border-radius', 'color')).toEqual(['rgb(255, 255, 255)', '9px', 'rgb(4, 5, 6)']);
      expect(styles(input, 'padding-top', 'padding-right', 'border')).toEqual(['1px', '2px', '3px solid rgb(1, 2, 3)']);

      search('laptop', { loading: true });
      expect(styles(input, 'padding-left', 'padding-right', 'border-width', 'border-color')).toEqual(['34px', '2px', '3px', 'rgb(16, 185, 129)']);
      input.focus();
      expect(styles(input, 'border-width', 'border-color')).toEqual(['3px', 'rgb(2, 2, 2)']);
      page.componentInstance.field().input.disable();
      expect(styles(input, 'color')).toEqual(['rgb(100, 116, 139)']);
      tick(300);
    }));
  });
});
