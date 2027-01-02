import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MCMultiSelectComponent } from './multi-select.component';

interface City {
  readonly id: number;
  readonly name: string;
  readonly zone?: string;
  readonly disabled?: boolean;
}

@Component({
  imports: [MCMultiSelectComponent, ReactiveFormsModule, FormsModule],
  template: `
    <div (keydown)="keys.push($event.key)">
      <label for="cities">Cities</label>
      <mc-multi-select class="cities" inputId="cities" optionLabel="name" optionValue="id" [options]="cities()" [formControl]="control"
        [filter]="filter()" [filterBy]="filterBy()" [showToggleAll]="toggleAll()" [showClear]="clear()" [loading]="loading()"
        [resetFilterOnHide]="reset()" [placeholder]="placeholder()" [maxSelectedLabels]="max()" panelClass="wide"
        (onChange)="events.push($event)" (onFilter)="events.push($event)" (onShow)="shown.set(shown() + 1)" />
      <mc-multi-select class="grouped" ariaLabel="Grouped" [group]="true" [options]="groups" [(ngModel)]="grouped" />
      <mc-multi-select class="templates" ariaLabel="Templates" optionLabel="name" [options]="cities()" [(ngModel)]="whole">
        <ng-template #selectedItems let-items>{{ items.length }}: {{ items[0].id }}</ng-template>
        <ng-template #option let-city><b>{{ city.id }}</b></ng-template>
        <ng-template #empty>Nothing here</ng-template>
      </mc-multi-select>
    </div>`,
  // It is measured without waiting for the list to open.
  styles: '::ng-deep .mc-select-panel { animation: none !important; } ::ng-deep .mc-multi-select { transition: none !important; }',
})
class TestMultiSelectHostComponent {
  readonly cities = signal<readonly City[] | undefined>([
    { id: 1, name: 'Córdoba', zone: 'Center' }, { id: 2, name: 'Mendoza', zone: 'West' }, { id: 3, name: 'Closed', disabled: true },
    { id: 4, name: 'Cordillera', zone: 'West' },
  ]);
  readonly groups = [{ label: 'Few', items: ['One', 'Two'] }, { label: 'Many', items: ['Ten'] }];
  readonly control = new FormControl<number[] | null>(null, Validators.required);
  readonly filter = signal(false);
  readonly filterBy = signal<string | undefined>(undefined);
  readonly toggleAll = signal(false);
  readonly clear = signal(false);
  readonly loading = signal(false);
  readonly reset = signal(false);
  readonly placeholder = signal<string | undefined>(undefined);
  readonly max = signal<number | null>(3);
  readonly grouped = signal<string[]>([]);
  readonly whole = signal<City[]>([]);
  readonly shown = signal(0);
  readonly events: unknown[] = [];
  readonly keys: string[] = [];
}

describe('MCMultiSelectComponent', () => {
  let fixture: ComponentFixture<TestMultiSelectHostComponent>;
  let host: TestMultiSelectHostComponent;
  let element: HTMLElement;
  let select: HTMLElement;
  let field: HTMLButtonElement;

  const panel = () => document.querySelector<HTMLElement>('body > .mc-select-panel');
  const list = () => panel()!.querySelector<HTMLElement>('[role="listbox"]')!;
  const searchField = () => panel()!.querySelector<HTMLInputElement>('input[type="text"]')!;
  const allBox = () => panel()!.querySelector<HTMLInputElement>('input[aria-label="Select all"]')!;
  const options = () => Array.from(panel()!.querySelectorAll<HTMLElement>('[role="option"]'));
  const texts = () => options().map(option => option.textContent!.trim());
  const marked = () => options().map(option => option.getAttribute('aria-selected') === 'true');
  const text = (target: HTMLElement = field) => target.textContent!.trim();
  const active = (from: HTMLElement = field) => document.getElementById(from.getAttribute('aria-activedescendant') ?? '')?.textContent?.trim() ?? null;
  const update = async () => {
    fixture.detectChanges();
    // `ngModel` gives its value to the field a moment later.
    await fixture.whenStable();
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
  const write = (value: string) => {
    searchField().value = value;
    searchField().dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
  };
  const choose = (value: number[] | null) => {
    host.control.setValue(value);
    fixture.detectChanges();
  };
  const styles = (target: Element, ...names: string[]) => names.map(name => getComputedStyle(target).getPropertyValue(name));

  beforeEach(async () => {
    fixture = TestBed.createComponent(TestMultiSelectHostComponent);
    host = fixture.componentInstance;
    element = fixture.nativeElement;
    element.style.cssText = 'position: fixed; top: 50px; left: 20px; width: 300px;';
    // As in an application: the list is placed once its options are in the page.
    fixture.autoDetectChanges();
    await update();
    select = element.querySelector('.cities')!;
    field = select.querySelector('button')!;
  });

  afterEach(() => {
    fixture.destroy();
    expect(panel()).toBeNull();
    document.documentElement.removeAttribute('style');
  });

  describe('value', () => {
    it('should show the texts of what is selected, how many they are, or the placeholder', () => {
      expect(text()).toBe('');
      expect(field.offsetHeight).toBeGreaterThan(25);
      host.placeholder.set('Choose');
      fixture.detectChanges();
      expect([text(), ...styles(field, 'color')]).toEqual(['Choose', 'rgb(100, 116, 139)']);

      choose([4, 1]);
      expect([text(), ...styles(field, 'color')]).toEqual(['Cordillera, Córdoba', 'rgb(51, 65, 85)']);
      host.max.set(1);
      fixture.detectChanges();
      expect(text()).toBe('2 items selected');
      host.max.set(null);
      fixture.detectChanges();
      expect(text()).toBe('Cordillera, Córdoba');
    });

    it('should show them when the options arrive later', () => {
      const cities = host.cities();
      host.cities.set(undefined);
      choose([2]);
      expect(text()).toBe('');
      host.cities.set(cities);
      fixture.detectChanges();
      expect(text()).toBe('Mendoza');
    });

    it('should add and remove what is clicked, in order, without closing', () => {
      click(select);
      [1, 0, 1].forEach(index => click(options()[index]));
      expect([host.control.value, host.control.dirty, host.control.touched]).toEqual([[1], true, false]);
      expect(marked()).toEqual([true, false, false, false]);
      expect(options().map(option => option.querySelector('input')!.checked)).toEqual([true, false, false, false]);
      const [cordoba, mendoza] = host.cities()!;
      expect(host.events).toEqual([{ value: [2], itemValue: mendoza }, { value: [2, 1], itemValue: cordoba }, { value: [1], itemValue: mendoza }]);
      click(document.body);
      expect([panel(), host.control.touched]).toEqual([null, true]);
    });

    it('should not change the array of the form', () => {
      const value = [1];
      choose(value);
      click(select);
      click(options()[1]);
      expect([value, host.control.value]).toEqual([[1], [1, 2]]);
    });

    it('should not choose a disabled option, nor open while it is disabled or loading', () => {
      click(select);
      click(options()[2]);
      expect([host.control.value, options()[2].querySelector('input')!.disabled]).toEqual([null, true]);
      click(select);

      host.loading.set(true);
      fixture.detectChanges();
      click(select);
      expect([panel(), field.getAttribute('aria-busy')]).toEqual([null, 'true']);
      host.loading.set(false);
      host.control.disable();
      fixture.detectChanges();
      click(select);
      expect([panel(), field.disabled]).toEqual([null, true]);
    });

    it('should recognize copies of whole options', async () => {
      host.whole.set([{ id: 2, name: 'Mendoza', zone: 'West' }]);
      await update();
      click(element.querySelector('.templates')!);
      expect(marked()).toEqual([false, true, false, false]);
      click(options()[1]);
      expect(host.whole()).toEqual([]);
    });

    it('should be cleared with its button, without opening', () => {
      const button = () => select.querySelector<HTMLElement>('.mc-multi-select-clear');
      host.clear.set(true);
      fixture.detectChanges();
      expect(button()).toBeNull();
      choose([1, 2]);
      click(button()!);
      expect([host.control.value, button(), panel()]).toEqual([null, null, null]);
      choose([1]);
      host.control.disable();
      fixture.detectChanges();
      expect(button()).toBeNull();
    });

    it('should show the error once the control is dirty', () => {
      expect(field.hasAttribute('aria-invalid')).toBeFalse();
      host.control.markAsDirty();
      fixture.detectChanges();
      expect([field.getAttribute('aria-invalid'), ...styles(select, 'border-top-color')]).toEqual(['true', 'rgb(248, 113, 113)']);
    });
  });

  describe('for screen readers', () => {
    it('should have a name and say what is open', () => {
      expect(element.querySelector('label')!.control).toBe(field);
      click(select);
      expect([field.getAttribute('aria-expanded'), field.getAttribute('aria-controls')]).toEqual(['true', list().id]);
      expect(list().getAttribute('aria-multiselectable')).toBe('true');
      expect(element.querySelector('.grouped button')!.getAttribute('aria-label')).toBe('Grouped');
    });
  });

  describe('select all', () => {
    beforeEach(() => {
      host.toggleAll.set(true);
      host.filter.set(true);
      fixture.detectChanges();
      click(select);
    });

    it('should select all that can be chosen, or none', () => {
      click(allBox());
      expect([host.control.value, allBox().checked]).toEqual([[1, 2, 4], true]);
      click(allBox());
      expect([host.control.value, allBox().checked]).toEqual([[], false]);
      expect(host.events).toEqual([{ value: [1, 2, 4], itemValue: undefined }, { value: [], itemValue: undefined }]);
    });

    it('should leave what the search hides as it is', () => {
      choose([2, 9]);
      write('cord');
      expect(allBox().checked).toBeFalse();
      click(allBox());
      expect([host.control.value, allBox().checked]).toEqual([[2, 9, 1, 4], true]);
      click(allBox());
      expect(host.control.value).toEqual([2, 9]);
    });

    it('should stay empty when there is nothing to select', () => {
      write('x');
      click(allBox());
      expect([host.control.value, allBox().checked]).toEqual([null, false]);
    });
  });

  describe('keyboard', () => {
    beforeEach(() => field.focus());

    it('should open on the first option, or on the first one that is selected', () => {
      ['ArrowDown', 'Enter', ' '].forEach(key => {
        press(key);
        expect(active()).withContext(key).toBe('Córdoba');
        press('Escape');
      });
      expect([panel(), document.activeElement, host.control.value]).toEqual([null, field, null]);
      choose([4]);
      press('ArrowDown');
      expect(active()).toBe('Cordillera');
    });

    it('should add and remove the active option without closing', () => {
      press('ArrowDown');
      press('Enter');
      press('ArrowDown');
      press(' ');
      expect([host.control.value, active()]).toEqual([[1, 2], 'Mendoza']);
      press('Enter');
      expect([host.control.value, !!panel()]).toEqual([[1], true]);
      press('ArrowUp', { altKey: true });
      expect([host.control.value, panel(), document.activeElement]).toEqual([[1, 2], null, field]);
    });

    it('should select several at once', () => {
      press('ArrowDown');
      press('ArrowDown', { shiftKey: true });
      expect(host.control.value).toEqual([1, 2]);
      press('ArrowDown', { shiftKey: true });
      expect(host.control.value).withContext('over a disabled one').toEqual([1, 2, 4]);

      choose([1]);
      press('End');
      press('Enter', { shiftKey: true });
      expect(host.control.value).withContext('from the nearest one').toEqual([1, 2, 4]);

      choose([]);
      press('Home', { shiftKey: true, ctrlKey: true });
      expect(host.control.value).toEqual([1, 2, 4]);
      choose([]);
      expect(press('a', { ctrlKey: true }).defaultPrevented).toBeTrue();
      expect(host.control.value).toEqual([1, 2, 4]);
    });

    it('should go with Tab around the field and what is above the options', () => {
      host.toggleAll.set(true);
      host.filter.set(true);
      fixture.detectChanges();
      press('ArrowDown');
      const visited = [false, false, false, true, true, true].map(shiftKey => {
        press('Tab', { shiftKey });
        return document.activeElement;
      });
      expect(visited).toEqual([allBox(), searchField(), field, searchField(), allBox(), field]);

      press('Tab');
      expect(press(' ').defaultPrevented).withContext('the checkbox has its own keys').toBeFalse();
      host.keys.length = 0;
      press('Escape');
      expect([panel(), document.activeElement, host.keys]).toEqual([null, field, []]);
    });

    it('should go on to the next field with Tab when there is nothing above', () => {
      press('ArrowDown');
      expect([press('Tab').defaultPrevented, panel(), host.control.value]).toEqual([false, null, null]);
    });
  });

  describe('search', () => {
    beforeEach(() => {
      host.filter.set(true);
      fixture.detectChanges();
      click(select);
    });

    it('should not take the focus until the user goes there', () => {
      expect(document.activeElement).toBe(field);
    });

    it('should show the options with that text, and choose them with the keyboard', () => {
      const status = () => panel()!.querySelector('[role="status"]')!.textContent!.trim();
      searchField().focus();
      write('cord');
      expect([texts(), status()]).toEqual([['Córdoba', 'Cordillera'], '2 results available']);
      expect([' ', 'a', 'Home', 'End'].map(key => press(key).defaultPrevented)).toEqual([false, false, false, false]);
      expect(press('Home', { shiftKey: true, ctrlKey: true }).defaultPrevented).toBeFalse();
      press('ArrowDown');
      press('ArrowDown');
      expect(active(searchField())).toBe('Cordillera');
      press('Enter');
      expect([host.control.value, searchField().value, document.activeElement]).toEqual([[4], 'cord', searchField()]);
      write('x');
      expect([texts(), status()]).toEqual([['No results found'], 'No results found']);
      expect(host.events).toEqual([{ filter: 'cord' }, { value: [4], itemValue: host.cities()![3] }, { filter: 'x' }]);
    });

    it('should look in the properties that it is told', () => {
      write('west');
      expect(texts()).toEqual(['No results found']);
      host.filterBy.set('name, zone');
      fixture.detectChanges();
      expect(texts()).toEqual(['Mendoza', 'Cordillera']);
      write('cordo');
      expect(texts()).toEqual(['Córdoba']);
    });

    it('should keep the search when the list closes, or forget it', () => {
      write('cord');
      click(select);
      click(select);
      expect([searchField().value, options().length]).toEqual(['cord', 2]);
      host.reset.set(true);
      fixture.detectChanges();
      click(select);
      click(select);
      expect([searchField().value, options().length]).toEqual(['', 4]);
      expect(host.shown()).toBe(3);
    });
  });

  describe('groups', () => {
    beforeEach(() => click(element.querySelector('.grouped')!));

    it('should have their title and their options', () => {
      const groups = Array.from(panel()!.querySelectorAll('[role="group"]'));
      expect(groups.map(group => [group.getAttribute('aria-label'), group.querySelector('.mc-multi-select-group-label')!.textContent])).toEqual([['Few', 'Few'], ['Many', 'Many']]);
      expect(groups.map(group => group.querySelectorAll('[role="option"]').length)).toEqual([2, 1]);
    });

    it('should be one list for the keyboard, and only show the ones with results', () => {
      ['End', 'Enter', 'ArrowUp', 'Enter'].forEach(key => press(key));
      expect(host.grouped()).toEqual(['Ten', 'Two']);
    });
  });

  describe('templates', () => {
    it('should show what is selected, each option and the empty list', async () => {
      const templates = element.querySelector<HTMLElement>('.templates')!;
      const button = templates.querySelector('button')!;
      host.whole.set([host.cities()![3], host.cities()![0]]);
      await update();
      const [visible, spoken] = Array.from(button.children);
      expect([visible.textContent!.trim(), visible.getAttribute('aria-hidden'), spoken.textContent]).toEqual(['2: 4', 'true', 'Cordillera, Córdoba']);

      click(templates);
      expect(options().map(option => [option.getAttribute('aria-label'), option.querySelector('b')!.textContent])[0]).toEqual(['Córdoba', '1']);
      host.cities.set([]);
      fixture.detectChanges();
      expect(texts()).toEqual(['Nothing here']);
    });
  });

  describe('look', () => {
    it('should have its own, in light and dark mode', () => {
      choose([2]);
      click(select);
      press('Home');
      field.blur();
      const box = (index: number) => styles(options()[index].querySelector('input')!, 'background-color', 'width');
      const look = () => [
        ...styles(select, 'background-color', 'border-top-color'), ...styles(panel()!, 'background-color'),
        ...styles(options()[0], 'background-color', 'color'), ...styles(options()[1], 'background-color', 'color'), ...box(0), ...box(1),
      ];
      document.documentElement.style.cssText = 'color-scheme: light; --p-checkbox-transition-duration: 0s;';
      expect(look()).toEqual(['rgb(255, 255, 255)', 'rgb(203, 213, 225)', 'rgb(255, 255, 255)', 'rgb(241, 245, 249)', 'rgb(51, 65, 85)',
        'rgba(0, 0, 0, 0)', 'rgb(51, 65, 85)', 'rgb(255, 255, 255)', '18px', 'rgb(16, 185, 129)', '18px']);
      document.documentElement.style.colorScheme = 'dark';
      expect(look()).toEqual(['rgb(9, 9, 11)', 'rgb(82, 82, 91)', 'rgb(24, 24, 27)', 'rgb(39, 39, 42)', 'rgb(255, 255, 255)',
        'rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)', 'rgb(9, 9, 11)', '18px', 'rgb(52, 211, 153)', '18px']);
    });

    it('should follow the theme of the application, with its own variables and not the ones of the select', () => {
      document.documentElement.style.cssText = `--p-form-field-background: rgb(1, 1, 1); --p-multiselect-border-color: rgb(2, 2, 2);
        --p-select-border-color: rgb(9, 9, 9); --p-overlay-select-background: rgb(3, 3, 3); --p-multiselect-option-padding: 9px;
        --p-select-option-padding: 1px;`;
      click(select);
      field.blur();
      expect([...styles(select, 'background-color', 'border-top-color'), ...styles(panel()!, 'background-color'), ...styles(options()[0], 'padding-top')])
        .toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)', 'rgb(3, 3, 3)', '9px']);
    });

    it('should have a list as wide as the field, with the classes of the application', () => {
      select.style.width = '250px';
      click(select);
      expect([panel()!.offsetWidth, panel()!.classList.contains('wide')]).toEqual([250, true]);
    });
  });
});
