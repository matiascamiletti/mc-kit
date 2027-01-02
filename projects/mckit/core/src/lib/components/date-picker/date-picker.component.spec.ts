import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MCDatePickerComponent } from './date-picker.component';

@Component({
  imports: [MCDatePickerComponent, ReactiveFormsModule, FormsModule],
  template: `
    <div (keydown)="keys.push($event.key)">
      <label for="date">Date</label>
      <mc-date-picker class="main" inputId="date" placeholder="Pick" [dateFormat]="format()" [locale]="locale()" [firstDayOfWeek]="firstDay()"
        [formControl]="control" />
      <mc-date-picker class="other" ariaLabel="Other" [(ngModel)]="other" [disabled]="disabled()" />
    </div>`,
  // It is measured without waiting for the panel to open.
  styles: '.main { width: 300px; } ::ng-deep .mc-date-picker-panel { animation: none !important; } ::ng-deep .mc-input-text { transition: none !important; }',
})
class TestDatePickerHostComponent {
  readonly control = new FormControl<unknown>('15/03/2026', Validators.required);
  readonly format = signal<string | undefined>('dd/mm/yy');
  readonly locale = signal<string | undefined>(undefined);
  readonly firstDay = signal<number | undefined>(undefined);
  readonly disabled = signal(false);
  readonly other = signal<unknown>(undefined);
  readonly keys: string[] = [];
}

describe('MCDatePickerComponent', () => {
  let fixture: ComponentFixture<TestDatePickerHostComponent>;
  let host: TestDatePickerHostComponent;
  let element: HTMLElement;
  let field: HTMLInputElement;

  const panel = () => document.querySelector<HTMLElement>('body > .mc-date-picker-panel');
  const inPanel = <T extends HTMLElement = HTMLElement>(selector: string) => panel()!.querySelector<T>(selector)!;
  const all = (selector: string) => Array.from(panel()!.querySelectorAll<HTMLButtonElement>(selector));
  const title = () => inPanel('.mc-date-picker-title').innerText.replace(/\s+/g, ' ').trim();
  const focused = () => document.activeElement === field ? 'field' : document.activeElement!.textContent!.trim();
  const cell = (text: string) => all('.mc-date-picker-cell:enabled').find(button => button.textContent!.trim() === text)!;
  const press = (key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    document.activeElement!.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  const pressAll = (...keys: string[]) => keys.forEach(key => press(key));
  const click = (target: Element) => {
    target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
  };
  const write = (text: string) => {
    field.focus();
    field.value = text;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
  };
  const set = (value: unknown) => {
    host.control.setValue(value);
    fixture.detectChanges();
  };
  const open = () => {
    field.focus();
    fixture.detectChanges();
  };
  const blur = () => {
    field.blur();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    jasmine.clock().install().mockDate(new Date(2026, 2, 10, 12));
    fixture = TestBed.createComponent(TestDatePickerHostComponent);
    host = fixture.componentInstance;
    element = fixture.nativeElement;
    element.style.cssText = 'position: fixed; top: 50px; left: 20px; width: 300px; color-scheme: light;';
    // As in an application, where the view changes before the panel is placed.
    fixture.autoDetectChanges();
    await fixture.whenStable();
    field = element.querySelector('#date')!;
  });

  afterEach(() => jasmine.clock().uninstall());

  describe('value', () => {
    it('should show the text of the form, and keep it', () => {
      expect(field.value).toBe('15/03/2026');
      expect(field.placeholder).toBe('Pick');
      set(null);
      expect(field.value).toBe('');
      set(new Date(2026, 11, 31, 23, 59));
      expect(field.value).toBe('31/12/2026');
      expect(host.control.dirty).toBeFalse();
    });

    it('should show a value that is not a date as it is, without changing it', () => {
      set('2026-07-04');
      open();
      expect(title()).toBe('March 2026');
      press('Tab');
      blur();
      expect([field.value, host.control.value]).toEqual(['2026-07-04', '2026-07-04']);
    });

    it('should give a text with the format while it is written, and tidy up the field at the end', () => {
      write('5/4/2026');
      expect([field.value, host.control.value, title()]).toEqual(['5/4/2026', '05/04/2026', 'April 2026']);
      expect(inPanel('.mc-date-picker-selected').textContent).toBe('5');
      blur();
      expect(field.value).toBe('05/04/2026');
    });

    it('should give null with what is not a date, and leave the field empty at the end', () => {
      write('31/02/2026');
      expect([field.value, host.control.value]).toEqual(['31/02/2026', null]);
      blur();
      expect(field.value).toBe('');
      write('');
      expect(host.control.value).toBeNull();
    });

    it('should use the format of PrimeNG when there is none', () => {
      host.format.set(undefined);
      set('03/15/2026');
      open();
      click(cell('20'));
      expect(host.control.value).toBe('03/20/2026');
    });

    it('should work with ngModel', async () => {
      const other = element.querySelector<HTMLInputElement>('.other input')!;
      other.focus();
      fixture.detectChanges();
      click(cell('20'));
      expect(host.other()).toBe('03/20/2026');
      host.disabled.set(true);
      fixture.detectChanges();
      expect(other.disabled).toBeTrue();
    });
  });

  describe('calendar', () => {
    it('should open with the focus, which stays in the field, and with a click', () => {
      open();
      expect([focused(), title()]).toEqual(['field', 'March 2026']);
      expect(field.getAttribute('aria-expanded')).toBe('true');
      expect(field.getAttribute('aria-controls')).toBe(panel()!.id);
      press('Escape');
      expect(panel()).toBeNull();
      click(field);
      expect(panel()).not.toBeNull();
    });

    it('should show the selected day and today, and not let choose the days of other months', () => {
      open();
      expect(inPanel('.mc-date-picker-selected').textContent).toBe('15');
      expect(inPanel('[aria-selected="true"]').textContent!.trim()).toBe('15');
      expect(inPanel('.mc-date-picker-today').getAttribute('aria-label')).toBe('Tuesday, March 10, 2026');
      expect(all('.mc-date-picker-day:disabled').map(day => day.textContent)).toEqual(['1', '2', '3', '4']);
    });

    it('should give the chosen day, close and go back to the field', () => {
      open();
      click(cell('20'));
      expect([host.control.value, field.value, focused(), panel()]).toEqual(['20/03/2026', '20/03/2026', 'field', null]);
      expect([host.control.dirty, host.control.touched]).toEqual([true, true]);
    });

    it('should go to other months with the buttons, and start from the value when it opens again', () => {
      open();
      click(inPanel('.mc-date-picker-next'));
      expect([title(), document.activeElement!.getAttribute('aria-label')]).toEqual(['April 2026', 'Next month']);
      click(inPanel('.mc-date-picker-previous'));
      click(inPanel('.mc-date-picker-previous'));
      expect(title()).toBe('February 2026');
      expect(host.control.value).toBe('15/03/2026');
      press('Escape');
      click(field);
      expect(title()).toBe('March 2026');
    });

    it('should choose the year and the month', () => {
      open();
      click(inPanel('.mc-date-picker-select-month'));
      expect([title(), focused(), all('.mc-date-picker-month').length]).toEqual(['2026', 'Mar', 12]);
      click(inPanel('.mc-date-picker-select-year'));
      expect([title(), focused()]).toEqual(['2020 - 2029', '2026']);
      click(inPanel('.mc-date-picker-previous'));
      click(cell('2014'));
      expect([title(), focused(), panel()!.querySelector('.mc-date-picker-selected')]).toEqual(['2014', 'Mar', null]);
      click(cell('Feb'));
      expect([title(), focused()]).toEqual(['February 2014', '15']);
      click(cell('5'));
      expect(host.control.value).toBe('05/02/2014');
    });

    it('should open and close with the icon', () => {
      const icon = element.querySelector('.main .mc-date-picker-icon')!;
      click(icon);
      expect([focused(), !!panel()]).toEqual(['field', true]);
      click(icon);
      expect([focused(), panel()]).toEqual(['field', null]);
      host.control.disable();
      fixture.detectChanges();
      click(icon);
      expect([field.disabled, panel()]).toEqual([true, null]);
    });

    it('should close with a click outside, and not with one inside', () => {
      open();
      click(inPanel('.mc-date-picker-header'));
      expect(panel()).not.toBeNull();
      click(document.body);
      expect(panel()).toBeNull();
      expect(host.control.touched).toBeTrue();
    });

    it('should be as wide as the field, next to it, and go away with it', () => {
      open();
      const [box, place] = [field.getBoundingClientRect(), panel()!.getBoundingClientRect()];
      expect([place.left, place.width]).toEqual([box.left, box.width]);
      expect(place.top - box.bottom).toBeCloseTo(2, 0);
      fixture.destroy();
      expect(panel()).toBeNull();
    });

    it('should stay above the field when there was no room below, also with the months, which are shorter', () => {
      const distance = () => field.getBoundingClientRect().top - panel()!.getBoundingClientRect().bottom;
      element.style.top = `${window.innerHeight - 40}px`;
      open();
      expect(distance()).toBeCloseTo(2, 0);
      element.style.top = '220px';
      click(inPanel('.mc-date-picker-select-month'));
      expect(distance()).toBeCloseTo(2, 0);
    });

    it('should follow the language and the first day of the week', () => {
      host.locale.set('es');
      host.firstDay.set(1);
      fixture.detectChanges();
      open();
      expect(title()).toBe('marzo 2026');
      expect(all('.mc-date-picker-weekday').map(day => day.innerText.trim())).toEqual(['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do']);
      expect(all('.mc-date-picker-weekday')[0].getAttribute('aria-label')).toBe('lunes');
      expect(all('.mc-date-picker-day')[0].textContent).toBe('23');
    });
  });

  describe('keyboard', () => {
    it('should go from the field to the selected day, or to today', () => {
      open();
      press('ArrowDown');
      expect(focused()).toBe('15');
      press('Escape');
      expect([focused(), panel()]).toEqual(['field', null]);
      set(null);
      press('ArrowDown');
      expect(focused()).withContext('it also opens').toBe('10');
    });

    it('should go through the days', () => {
      open();
      press('ArrowDown');
      const steps: [string, string, string][] = [
        ['ArrowRight', '16', 'March'], ['ArrowDown', '23', 'March'], ['ArrowLeft', '22', 'March'], ['ArrowUp', '15', 'March'],
        ['End', '31', 'March'], ['PageUp', '28', 'February'], ['Home', '1', 'February'], ['ArrowLeft', '31', 'January'],
        ['PageDown', '28', 'February'], ['ArrowDown', '1', 'March'], ['ArrowUp', '28', 'February'], ['ArrowRight', '1', 'March'],
      ];
      steps.forEach(([key, day, month]) => {
        expect(press(key).defaultPrevented).toBeTrue();
        expect([focused(), title()]).withContext(`${key} to ${day}`).toEqual([day, `${month} 2026`]);
      });
      expect(host.control.value).toBe('15/03/2026');
      expect(all('.mc-date-picker-cell[tabindex="0"]').length).toBe(1);
    });

    it('should go through the months and the years', () => {
      open();
      click(inPanel('.mc-date-picker-select-month'));
      pressAll('ArrowUp', 'ArrowDown', 'ArrowRight');
      expect([focused(), title()]).toEqual(['Jul', '2026']);
      pressAll('ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowRight');
      expect([focused(), title()]).toEqual(['Jan', '2027']);
      click(inPanel('.mc-date-picker-select-year'));
      pressAll('ArrowDown', 'ArrowDown');
      expect(focused()).toBe('2029');
      press('ArrowRight');
      expect([focused(), title()]).toEqual(['2030', '2030 - 2039']);
    });

    it('should keep the focus going around the panel', () => {
      open();
      press('ArrowDown');
      const stops = Array.from({ length: 5 }, () => {
        press('Tab');
        return document.activeElement!.getAttribute('aria-label');
      });
      expect(stops).toEqual(['Previous month', 'March, choose month', '2026, choose year', 'Next month', 'Sunday, March 15, 2026']);
      press('Tab', { shiftKey: true });
      expect(document.activeElement!.getAttribute('aria-label')).toBe('Next month');
    });

    it('should close with Enter, Escape and Tab from the field, and keep for itself only the keys that it uses', () => {
      open();
      expect(press('Enter').defaultPrevented).toBeTrue();
      expect(panel()).toBeNull();
      expect(press('Enter').defaultPrevented).withContext('closed').toBeFalse();
      click(field);
      press('Escape');
      expect(panel()).toBeNull();
      press('Escape');
      click(field);
      expect(press('Tab').defaultPrevented).toBeFalse();
      expect(panel()).toBeNull();
      expect(host.keys).toEqual(['Enter', 'Escape', 'Tab']);
    });
  });

  it('should show and say that it is invalid once it was changed', () => {
    set(null);
    expect(field.hasAttribute('aria-invalid')).toBeFalse();
    write('x');
    blur();
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(getComputedStyle(field).borderTopColor).toBe('rgb(248, 113, 113)');
  });
});
