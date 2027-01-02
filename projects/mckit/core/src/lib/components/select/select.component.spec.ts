import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MCSelectComponent } from './select.component';

interface City {
  readonly id: number;
  readonly name: string;
  readonly disabled?: boolean;
}

@Component({
  imports: [MCSelectComponent, ReactiveFormsModule, FormsModule],
  template: `
    <div (keydown)="keys.push($event.key)" (keyup.enter)="keys.push('sent')">
      <label for="city">City</label>
      <mc-select class="city" inputId="city" optionLabel="name" optionValue="id" [options]="cities()" [formControl]="control" [filter]="filter()"
        [loading]="loading()" [placeholder]="placeholder()" (onChange)="events.push($event)" (onFilter)="events.push($event)" />
      <mc-select class="whole" ariaLabel="Whole" optionLabel="name" [options]="cities()" [(ngModel)]="whole" [disabled]="disabled()" />
      <mc-select class="plain" [options]="['One', 'Two']" placeholder="Pick one" />
    </div>`,
  // It is measured without waiting for the list to open.
  styles: '::ng-deep .mc-select-panel { animation: none !important; } ::ng-deep .mc-select { transition: none !important; }',
})
class TestSelectHostComponent {
  readonly cities = signal<readonly City[] | undefined>([
    { id: 1, name: 'Córdoba' }, { id: 2, name: 'Mendoza' }, { id: 3, name: 'Closed', disabled: true }, { id: 4, name: 'Cordillera' },
  ]);
  readonly control = new FormControl<number | null>(null, Validators.required);
  readonly filter = signal(false);
  readonly loading = signal(false);
  readonly disabled = signal(false);
  readonly placeholder = signal<string | undefined>(undefined);
  readonly whole = signal<City | undefined>(undefined);
  readonly events: unknown[] = [];
  readonly keys: string[] = [];
}

describe('MCSelectComponent', () => {
  let fixture: ComponentFixture<TestSelectHostComponent>;
  let host: TestSelectHostComponent;
  let element: HTMLElement;
  let select: HTMLElement;
  let field: HTMLButtonElement;

  const panel = () => document.querySelector<HTMLElement>('body > .mc-select-panel');
  const list = () => panel()!.querySelector<HTMLElement>('[role="listbox"]')!;
  const searchField = () => panel()!.querySelector('input')!;
  const options = () => Array.from(panel()!.querySelectorAll<HTMLElement>('[role="option"]'));
  const texts = () => options().map(option => option.textContent!.trim());
  /** Text of the option that screen readers are on. */
  const active = (from: HTMLElement = field) => document.getElementById(from.getAttribute('aria-activedescendant') ?? '')?.textContent ?? null;
  const update = async () => {
    fixture.detectChanges();
    // `ngModel` gives its value to the field a moment later.
    await new Promise(resolve => setTimeout(resolve));
    fixture.detectChanges();
  };
  const click = (target: HTMLElement) => {
    target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    target.click();
    fixture.detectChanges();
  };
  const press = (key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    document.activeElement!.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  const write = (text: string) => {
    searchField().value = text;
    searchField().dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
  };
  const styles = (target: Element, ...names: string[]) => names.map(name => getComputedStyle(target).getPropertyValue(name));

  beforeEach(async () => {
    fixture = TestBed.createComponent(TestSelectHostComponent);
    host = fixture.componentInstance;
    element = fixture.nativeElement;
    element.style.cssText = 'position: fixed; top: 50px; left: 20px; width: 300px;';
    // As in an application: the list is placed once its options are in the page.
    fixture.autoDetectChanges();
    await update();
    select = element.querySelector('.city')!;
    field = select.querySelector('button')!;
  });

  afterEach(() => {
    fixture.destroy();
    expect(panel()).toBeNull();
    document.documentElement.removeAttribute('style');
  });

  describe('value', () => {
    it('should show the text of the value of the control, or the placeholder', () => {
      expect(field.textContent!.trim()).toBe('');
      expect(field.offsetHeight).toBeGreaterThan(25);
      host.placeholder.set('Choose');
      fixture.detectChanges();
      expect(field.textContent).toBe('Choose');
      expect(styles(field, 'color')).toEqual(['rgb(100, 116, 139)']);

      host.control.setValue(2);
      fixture.detectChanges();
      expect(field.textContent).toBe('Mendoza');
      expect(styles(field, 'color')).toEqual(['rgb(51, 65, 85)']);
    });

    it('should show it when the options arrive later', () => {
      const cities = host.cities();
      host.cities.set(undefined);
      host.control.setValue(2);
      fixture.detectChanges();
      expect(field.textContent!.trim()).toBe('');
      host.cities.set(cities);
      fixture.detectChanges();
      expect(field.textContent).toBe('Mendoza');
    });

    it('should give the control what is chosen, just once', () => {
      click(select);
      click(options()[1]);
      expect([host.control.value, host.control.dirty, host.control.touched]).toEqual([2, true, true]);
      expect([field.textContent, panel(), document.activeElement]).toEqual(['Mendoza', null, field]);
      click(select);
      click(options()[1]);
      expect(panel()).toBeNull();
      expect(host.events).toEqual([{ value: 2 }]);
    });

    it('should work with ngModel and whole options, also with a copy of one or one that is not in the list', async () => {
      const whole = element.querySelector<HTMLElement>('.whole')!;
      click(whole);
      click(options()[0]);
      expect(host.whole()).toBe(host.cities()![0]);

      host.whole.set({ id: 2, name: 'Mendoza' });
      await update();
      click(whole);
      expect(options().map(option => option.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false', 'false']);

      host.whole.set({ id: 9, name: 'Salta' });
      await update();
      expect(whole.textContent!.trim()).toBe('Salta');
    });

    it('should not open while it is disabled or loading', async () => {
      const whole = element.querySelector<HTMLElement>('.whole')!;
      host.disabled.set(true);
      host.control.disable();
      await update();
      [whole, select].forEach(target => click(target));
      expect([panel(), field.disabled, whole.querySelector('button')!.disabled]).toEqual([null, true, true]);

      host.control.enable();
      host.loading.set(true);
      await update();
      field.focus();
      click(select);
      press('ArrowDown');
      expect([panel(), field.disabled, field.getAttribute('aria-busy')]).toEqual([null, false, 'true']);
      expect(select.querySelector('.mc-select-spinner')).not.toBeNull();
    });

    it('should not choose a disabled option', () => {
      click(select);
      click(options()[2]);
      expect([host.control.value, options()[2].getAttribute('aria-disabled')]).toEqual([null, 'true']);
      expect(panel()).not.toBeNull();
    });

    it('should show the error once the control is dirty', () => {
      expect(field.hasAttribute('aria-invalid')).toBeFalse();
      host.control.markAsDirty();
      fixture.detectChanges();
      expect(field.getAttribute('aria-invalid')).toBe('true');
      expect(styles(select, 'border-top-color')).toEqual(['rgb(248, 113, 113)']);
    });
  });

  describe('for screen readers', () => {
    it('should have a name and say what is open', () => {
      expect(element.querySelector('label')!.control).toBe(field);
      expect([field.getAttribute('role'), field.getAttribute('aria-expanded'), field.hasAttribute('aria-controls')]).toEqual(['combobox', 'false', false]);
      click(select);
      expect([field.getAttribute('aria-expanded'), field.getAttribute('aria-controls')]).toEqual(['true', list().id]);
      const names = ['.city', '.whole', '.plain'].map(name => element.querySelector(`${name} button`)!.getAttribute('aria-label'));
      expect(names).toEqual([null, 'Whole', 'Pick one']);
    });
  });

  describe('keyboard', () => {
    beforeEach(() => field.focus());

    it('should open the list, and move through the options that can be chosen', () => {
      press('ArrowDown');
      expect(panel()).not.toBeNull();
      expect(active()).toBeNull();
      const visited = ['ArrowDown', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Home', 'End'].map(key => {
        press(key);
        return active();
      });
      expect(visited).toEqual(['Córdoba', 'Córdoba', 'Mendoza', 'Cordillera', 'Cordillera', 'Córdoba', 'Cordillera']);
      expect(document.activeElement).toBe(field);
    });

    it('should open it from the end, and on what is chosen', () => {
      press('ArrowUp');
      expect(active()).toBe('Cordillera');
      press('Escape');
      host.control.setValue(2);
      fixture.detectChanges();
      press('Enter');
      expect(active()).toBe('Mendoza');
    });

    it('should choose with Enter, Space, Tab and Alt + ArrowUp', () => {
      const chosen = [['Enter', {}], [' ', {}], ['Tab', {}], ['ArrowUp', { altKey: true }]].map(([key, init], index) => {
        press(index % 2 ? 'Home' : 'End');
        const event = press(key as string, init as KeyboardEventInit);
        return [host.control.value, panel(), event.defaultPrevented];
      });
      // With Tab, the focus goes on.
      expect(chosen).toEqual([[4, null, true], [1, null, true], [4, null, false], [1, null, true]]);
    });

    it('should close with Escape without choosing, and keep the key for itself only then', () => {
      press('End');
      press('Escape');
      expect([panel(), host.control.value]).toEqual([null, null]);
      expect(host.keys).toEqual([]);
      press('Escape');
      expect(host.keys).toEqual(['Escape']);
    });

    it('should find an option by its text', () => {
      const now = spyOn(performance, 'now').and.returnValue(10000);
      press('c');
      expect([!!panel(), active()]).toEqual([true, 'Córdoba']);
      'ord'.split('').forEach(key => press(key));
      expect(active()).toBe('Cordillera');
      now.and.returnValue(11000);
      press('M');
      expect(active()).toBe('Mendoza');
      press('x');
      expect(active()).toBe('Mendoza');
    });

    it('should leave the shortcuts to the browser', () => {
      expect(press('c', { ctrlKey: true }).defaultPrevented).toBeFalse();
      expect(press('c', { metaKey: true }).defaultPrevented).toBeFalse();
      expect(press('Tab').defaultPrevented).toBeFalse();
      expect(panel()).toBeNull();
    });

    it('should not send the form with the Enter that chooses', () => {
      field.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
      expect(host.keys).toEqual([]);
    });

    it('should show the active option of a long list', () => {
      host.cities.set(Array.from({ length: 50 }, (_, id) => ({ id, name: `City ${id}` })));
      fixture.detectChanges();
      const isVisible = (index: number) => {
        const [box, option] = [list(), options()[index]].map(target => target.getBoundingClientRect());
        return option.top >= box.top && option.bottom <= box.bottom;
      };
      press('End');
      expect([list().offsetHeight, isVisible(49), isVisible(0)]).toEqual([200, true, false]);
      press('PageUp');
      expect([isVisible(0), active()]).toEqual([true, 'City 49']);
      press('Escape');
      host.control.setValue(30);
      fixture.detectChanges();
      press('ArrowDown');
      expect(isVisible(30)).toBeTrue();
    });
  });

  describe('search', () => {
    beforeEach(() => {
      host.filter.set(true);
      fixture.detectChanges();
      click(select);
    });

    it('should take the focus, and give it back', () => {
      expect(document.activeElement).toBe(searchField());
      expect(host.control.touched).toBeFalse();
      press('Escape');
      expect([panel(), document.activeElement, host.control.touched]).toEqual([null, field, true]);
    });

    it('should show the options with that text, and say how many there are', () => {
      const status = () => panel()!.querySelector('[role="status"]')!.textContent!.trim();
      expect(status()).toBe('');
      write('cord');
      expect([texts(), status()]).toEqual([['Córdoba', 'Cordillera'], '2 results available']);
      write('x');
      expect([texts(), status()]).toEqual([['No results found'], 'No results found']);
      click(options()[0]);
      expect(host.control.value).toBeNull();
      expect(host.events).toEqual([{ filter: 'cord' }, { filter: 'x' }]);
    });

    it('should choose with the keyboard, without taking the keys of the text', () => {
      const own = ['Home', 'End', ' ', 'a', 'ArrowLeft'].map(key => press(key).defaultPrevented);
      expect(own).toEqual([false, false, false, false, false]);
      write('cord');
      press('Enter');
      expect(panel()).withContext('nothing is active').not.toBeNull();
      press('ArrowDown');
      press('ArrowDown');
      expect(active(searchField())).toBe('Cordillera');
      press('Enter');
      expect([host.control.value, panel(), document.activeElement]).toEqual([4, null, field]);
    });

    it('should keep the text until the form changes the value, and always show what is chosen', () => {
      write('cord');
      press('Escape');
      host.control.markAsDirty();
      click(select);
      expect([searchField().value, options().length]).toEqual(['cord', 2]);
      host.control.setValue(2);
      fixture.detectChanges();
      expect([searchField().value, options().length, field.textContent]).toEqual(['', 4, 'Mendoza']);
      write('cord');
      expect(field.textContent).toBe('Mendoza');
    });
  });

  describe('list', () => {
    it('should be as wide as the field, below it or above when there is no room', () => {
      select.style.width = '250px';
      click(select);
      const [below, box] = [panel()!, select].map(target => target.getBoundingClientRect());
      expect([below.width, below.left, below.top - box.bottom].map(Math.round)).toEqual([250, Math.round(box.left), 2]);
      click(select);

      element.style.top = `${document.documentElement.clientHeight - 60}px`;
      click(select);
      const [above, moved] = [panel()!, select].map(target => target.getBoundingClientRect());
      expect(Math.round(moved.top - above.bottom)).toBe(2);
    });

    it('should stay next to the field when its options change', () => {
      element.style.top = `${document.documentElement.clientHeight - 60}px`;
      host.filter.set(true);
      fixture.detectChanges();
      click(select);
      write('men');
      const [box, place] = [panel()!, select].map(target => target.getBoundingClientRect());
      expect([place.top - box.bottom, box.top - place.bottom].some(gap => Math.abs(gap - 2) < 1)).toBeTrue();
    });

    it('should go above what contains the field', () => {
      element.style.zIndex = '5000';
      click(select);
      expect(Number(panel()!.style.zIndex)).toBe(5001);
    });

    it('should close with a click outside or with the one that opened it, and not take the focus from the page', () => {
      click(select);
      click(select);
      expect(panel()).toBeNull();
      click(select);
      field.blur();
      click(document.body);
      expect([panel(), document.activeElement, host.control.touched]).toEqual([null, document.body, true]);
    });

    it('should go away with the field', () => {
      click(select);
      fixture.destroy();
      expect(panel()).toBeNull();
    });

    it('should mark the option under the mouse, without taking the focus', () => {
      field.focus();
      click(select);
      options()[1].dispatchEvent(new MouseEvent('mouseenter'));
      options()[2].dispatchEvent(new MouseEvent('mouseenter'));
      fixture.detectChanges();
      expect(active()).toBe('Mendoza');
      const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
      options()[1].dispatchEvent(event);
      expect(event.defaultPrevented).toBeTrue();
    });
  });

  describe('look', () => {
    it('should have its own, in light and dark mode', () => {
      const look = () => [
        ...styles(select, 'background-color', 'border-top-color', 'border-top-left-radius'),
        ...styles(field, 'color', 'font-size', 'padding-left', 'text-align'),
        ...styles(panel()!, 'background-color', 'border-top-color'),
        ...styles(options()[1], 'background-color', 'color'),
      ];
      host.control.setValue(2);
      click(select);
      press('Home');
      field.blur();
      document.documentElement.style.colorScheme = 'light';
      expect(look()).toEqual(['rgb(255, 255, 255)', 'rgb(203, 213, 225)', '6px', 'rgb(51, 65, 85)', '14px', '10px', 'start',
        'rgb(255, 255, 255)', 'rgb(226, 232, 240)', 'rgb(236, 253, 245)', 'rgb(4, 120, 87)']);
      document.documentElement.style.colorScheme = 'dark';
      expect(look().slice(0, 4)).toEqual(['rgb(9, 9, 11)', 'rgb(82, 82, 91)', '6px', 'rgb(255, 255, 255)']);
      expect(look().slice(7)).toEqual(['rgb(24, 24, 27)', 'rgb(63, 63, 70)', 'rgba(52, 211, 153, 0.16)', 'rgba(255, 255, 255, 0.87)']);
    });

    it('should follow the theme of the application', () => {
      document.documentElement.style.cssText = `--p-form-field-background: rgb(1, 1, 1); --p-select-border-color: rgb(2, 2, 2);
        --p-overlay-select-background: rgb(3, 3, 3); --p-select-option-padding: 9px;`;
      click(select);
      field.blur();
      expect([...styles(select, 'background-color', 'border-top-color'), ...styles(panel()!, 'background-color'), ...styles(options()[0], 'padding-top')])
        .toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)', 'rgb(3, 3, 3)', '9px']);
    });
  });
});
