import { Component, ErrorHandler, signal } from '@angular/core';
import { ComponentFixture, fakeAsync, flush, TestBed, tick } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, of, Subject, throwError } from 'rxjs';
import { MCAutocompleteComponent } from './autocomplete.component';

interface City {
  readonly id: number;
  readonly name: string;
  readonly disabled?: boolean;
}

const CITIES: readonly City[] = [{ id: 1, name: 'Córdoba' }, { id: 2, name: 'Closed', disabled: true }, { id: 3, name: 'Corrientes' }];

@Component({
  imports: [MCAutocompleteComponent, ReactiveFormsModule, FormsModule],
  template: `
    <div (keydown)="keys.push($event.key)">
      <label for="city">City</label>
      <mc-autocomplete class="city" inputId="city" optionLabel="name" optionValue="id" [search]="search" [formControl]="control"
        [showClear]="true" placeholder="Search" />
      <mc-autocomplete class="whole" ariaLabel="Whole" optionLabel="name" [search]="search" [(ngModel)]="whole" [disabled]="disabled()" />
      <button type="button">Next</button>
    </div>`,
  // It is measured without waiting for the list to open.
  styles: '::ng-deep .mc-select-panel { animation: none !important; } ::ng-deep .mc-input-text { transition: none !important; }',
})
class TestAutocompleteHostComponent {
  readonly control = new FormControl<unknown>(null, Validators.required);
  readonly disabled = signal(false);
  readonly whole = signal<unknown>(undefined);
  readonly queries: string[] = [];
  readonly keys: string[] = [];
  respond: (query: string) => Observable<readonly unknown[]> = () => of(CITIES);
  readonly search = (query: string) => {
    this.queries.push(query);
    return this.respond(query);
  };
}

describe('MCAutocompleteComponent', () => {
  let fixture: ComponentFixture<TestAutocompleteHostComponent>;
  let host: TestAutocompleteHostComponent;
  let element: HTMLElement;
  let field: HTMLInputElement;

  const panel = () => document.querySelector<HTMLElement>('body > .mc-select-panel');
  const options = () => Array.from(panel()!.querySelectorAll<HTMLElement>('[role="option"]'));
  const texts = () => panel() && options().map(option => option.textContent!.trim());
  const active = () => document.getElementById(field.getAttribute('aria-activedescendant') ?? '')?.textContent ?? null;
  const icon = (name: string) => element.querySelector<SVGElement>(`.city .${name}`);
  const write = (text: string, target = field) => {
    target.focus();
    target.value = text;
    target.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
  };
  const wait = (ms: number) => {
    tick(ms);
    fixture.detectChanges();
  };
  /** Writes and waits for the options. */
  const search = (text: string, target = field) => {
    write(text, target);
    wait(300);
  };
  const press = (key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    document.activeElement!.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  const click = (target: Element) => {
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    target.dispatchEvent(down);
    target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    return down;
  };

  beforeEach(fakeAsync(() => {
    fixture = TestBed.createComponent(TestAutocompleteHostComponent);
    host = fixture.componentInstance;
    element = fixture.nativeElement;
    element.style.cssText = 'position: fixed; top: 50px; left: 20px; width: 300px;';
    fixture.detectChanges();
    flush();
    fixture.detectChanges();
    field = element.querySelector('#city')!;
  }));

  afterEach(() => {
    fixture.destroy();
    expect(panel()).toBeNull();
  });

  describe('search', () => {
    it('should wait for a pause before it searches, and only once', fakeAsync(() => {
      write('c');
      wait(299);
      write('co');
      wait(299);
      expect([host.queries, panel()]).toEqual([[], null]);
      wait(1);
      expect([host.queries, texts()]).toEqual([['co'], ['Córdoba', 'Closed', 'Corrientes']]);
    }));

    it('should ignore the answers that arrive late', fakeAsync(() => {
      const answers: Record<string, Subject<readonly unknown[]>> = { a: new Subject(), ab: new Subject() };
      host.respond = query => answers[query];
      search('a');
      write('ab');
      answers['a'].next([{ id: 9, name: 'Late' }]);
      fixture.detectChanges();
      expect(panel()).withContext('before the next search').toBeNull();
      wait(300);
      answers['a'].next([{ id: 9, name: 'Late' }]);
      answers['ab'].next([{ id: 8, name: 'Abc' }]);
      fixture.detectChanges();
      expect(texts()).toEqual(['Abc']);
    }));

    it('should not open the list when the user has already left, or deleted the text', fakeAsync(() => {
      const answer = new Subject<readonly unknown[]>();
      host.respond = () => answer;
      search('a');
      element.querySelector('button')!.focus();
      answer.next(CITIES);
      fixture.detectChanges();
      expect([panel(), host.control.touched]).toEqual([null, true]);

      search('a');
      write('');
      answer.next(CITIES);
      fixture.detectChanges();
      expect(panel()).toBeNull();
    }));

    it('should not search for blank texts', fakeAsync(() => {
      search('  ');
      expect([host.queries, panel(), host.control.value]).toEqual([[], null, '  ']);
    }));

    it('should show that it is searching, and that there are no results', fakeAsync(() => {
      const answer = new Subject<readonly unknown[]>();
      host.respond = () => answer;
      search('a');
      expect([!!icon('mc-select-spinner'), !!icon('mc-autocomplete-clear'), field.getAttribute('aria-busy')]).toEqual([true, false, 'true']);
      answer.next([]);
      fixture.detectChanges();
      expect([!!icon('mc-select-spinner'), !!icon('mc-autocomplete-clear'), field.getAttribute('aria-busy')]).toEqual([false, true, null]);
      expect(texts()).toEqual(['No results found']);
      expect(element.querySelector('.city [role="status"]')!.textContent!.trim()).toBe('No results found');
    }));

    it('should keep on searching after an error, which the application gets', fakeAsync(() => {
      const handle = spyOn(TestBed.inject(ErrorHandler), 'handleError');
      const error = new Error('Network');
      host.respond = () => throwError(() => error);
      search('a');
      expect([handle.calls.allArgs(), panel(), icon('mc-select-spinner')]).toEqual([[[error]], null, null]);
      host.respond = () => of(CITIES);
      search('ab');
      expect(options().length).toBe(3);
    }));
  });

  describe('value', () => {
    it('should give the form the text and, when an option is chosen, its value', fakeAsync(() => {
      search('co');
      expect(host.control.value).toBe('co');
      const down = click(options()[2]);
      expect([host.control.value, field.value, panel()]).toEqual([3, 'Corrientes', null]);
      expect([down.defaultPrevented, document.activeElement]).toEqual([true, field]);
      wait(1000);
      expect(host.queries).withContext('choosing is not a search').toEqual(['co']);
    }));

    it('should give the whole option without `optionValue`, and work with ngModel', fakeAsync(() => {
      const whole = element.querySelector<HTMLInputElement>('.whole input')!;
      search('co', whole);
      click(options()[0]);
      flush();
      fixture.detectChanges();
      expect([host.whole(), whole.value]).toEqual([CITIES[0], 'Córdoba']);
      host.whole.set(CITIES[2]);
      fixture.detectChanges();
      flush();
      fixture.detectChanges();
      expect(whole.value).toBe('Corrientes');
    }));

    it('should show the value that comes from outside', () => {
      const shown = ['Rosario', 7, 0, null, undefined].map(value => {
        host.control.setValue(value);
        fixture.detectChanges();
        return field.value;
      });
      expect(shown).toEqual(['Rosario', '7', '0', '', '']);
    });

    it('should forget the search when the value changes from outside', fakeAsync(() => {
      write('co');
      host.control.reset();
      wait(300);
      expect([host.queries, field.value, panel()]).toEqual([[], '', null]);
    }));

    it('should leave null when it is emptied, with the keyboard or the button', fakeAsync(() => {
      expect(icon('mc-autocomplete-clear')).toBeNull();
      search('co');
      write('');
      expect([host.control.value, panel()]).toEqual([null, null]);

      search('co');
      const down = click(icon('mc-autocomplete-clear')!);
      expect([host.control.value, field.value, panel(), icon('mc-autocomplete-clear')]).toEqual([null, '', null, null]);
      expect([down.defaultPrevented, document.activeElement]).toEqual([true, field]);
    }));

    it('should not choose a disabled option', fakeAsync(() => {
      search('co');
      click(options()[1]);
      expect([host.control.value, options()[1].getAttribute('aria-disabled')]).toEqual(['co', 'true']);
    }));
  });

  describe('keyboard', () => {
    it('should go through the options that are not disabled, and choose with Enter', fakeAsync(() => {
      search('co');
      expect(active()).toBeNull();
      const actives = ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'Home', 'ArrowUp'].map(key => {
        press(key);
        return active();
      });
      expect(actives).toEqual(['Córdoba', 'Corrientes', 'Corrientes', 'Córdoba', null, 'Corrientes']);
      host.keys.length = 0;
      expect(press('Enter').defaultPrevented).toBeTrue();
      expect([host.control.value, panel(), host.keys]).toEqual([3, null, []]);
    }));

    it('should choose with Tab, and let the focus go on', fakeAsync(() => {
      search('co');
      press('ArrowDown');
      expect([press('Tab').defaultPrevented, host.control.value, panel()]).toEqual([false, 1, null]);
    }));

    it('should keep the text with Enter or Escape when there is no active option', fakeAsync(() => {
      ['Enter', 'Escape'].forEach(key => {
        host.keys.length = 0;
        search('co');
        expect(press(key).defaultPrevented).withContext(key).toBeTrue();
        expect([host.control.value, field.value, panel(), host.keys]).withContext(key).toEqual(['co', 'co', null, []]);
      });
    }));

    it('should leave the keys for the form while the list is closed', () => {
      field.focus();
      expect(['Enter', 'Escape', 'ArrowDown'].map(key => press(key).defaultPrevented)).toEqual([false, false, false]);
      expect(host.keys).toEqual(['Enter', 'Escape', 'ArrowDown']);
    });

    it('should not use the keys that compose a character', fakeAsync(() => {
      search('co');
      press('ArrowDown');
      expect(press('Enter', { isComposing: true }).defaultPrevented).toBeFalse();
      expect(panel()).not.toBeNull();
    }));
  });

  describe('field', () => {
    it('should say what it is to screen readers', fakeAsync(() => {
      const names = ['role', 'aria-autocomplete', 'aria-expanded', 'aria-controls', 'placeholder'];
      expect(names.map(name => field.getAttribute(name))).toEqual(['combobox', 'list', 'false', null, 'Search']);
      search('co');
      const list = panel()!.querySelector('[role="listbox"]')!;
      expect(names.map(name => field.getAttribute(name))).toEqual(['combobox', 'list', 'true', list.id, 'Search']);
      expect(element.querySelector('.city [role="status"]')!.textContent!.trim()).toBe('3 results available');
      expect(element.querySelector('.whole input')!.getAttribute('aria-label')).toBe('Whole');
    }));

    it('should have the list below, as wide as the field at least', fakeAsync(() => {
      search('co');
      TestBed.tick();
      const [input, list] = [field, panel()!].map(target => target.getBoundingClientRect());
      expect([list.left, list.top]).toEqual([input.left, input.bottom + 2]);
      expect(list.width).toBeGreaterThanOrEqual(input.width);
    }));

    it('should close with a click outside', fakeAsync(() => {
      search('co');
      TestBed.tick();
      click(element.querySelector('label')!);
      expect(panel()).toBeNull();
    }));

    it('should be invalid once it changes, and disabled by the form or the input', fakeAsync(() => {
      expect(field.getAttribute('aria-invalid')).toBeNull();
      write('a');
      write('');
      expect(field.getAttribute('aria-invalid')).toBe('true');
      host.control.disable();
      host.disabled.set(true);
      fixture.detectChanges();
      expect(Array.from(element.querySelectorAll('input')).map(({ disabled }) => disabled)).toEqual([true, true]);
    }));

    it('should follow the theme of the application, also in the list', fakeAsync(() => {
      document.documentElement.style.cssText = '--p-autocomplete-option-color: rgb(1, 1, 1); --p-inputtext-color: rgb(2, 2, 2);';
      search('co');
      expect([options()[0], field].map(target => getComputedStyle(target).color)).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)']);
      document.documentElement.removeAttribute('style');
    }));
  });
});
