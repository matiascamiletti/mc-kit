import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MCInputNumberDirective } from './input-number.directive';

@Component({
  imports: [MCInputNumberDirective, ReactiveFormsModule],
  template: `
    <input type="text" mcInputNumber [currency]="currency()" [locale]="locale()" [maxFractionDigits]="9" [formControl]="control" />`,
})
class TestInputNumberHostComponent {
  readonly control = new FormControl<unknown>(null);
  readonly currency = signal<string | undefined>('USD');
  readonly locale = signal('en-US');
}

describe('MCInputNumberDirective', () => {
  let fixture: ComponentFixture<TestInputNumberHostComponent>;
  let host: TestInputNumberHostComponent;
  let field: HTMLInputElement;
  let values: unknown[];

  /** What the field shows, with `|` where the cursor is. */
  const shown = () => `${field.value.slice(0, field.selectionStart!)}|${field.value.slice(field.selectionEnd!)}`;
  /** Sets a value and the cursor, or what is selected between two `|`. */
  const start = (value: unknown, text: string) => {
    host.control.reset(value);
    const [before, selected, after] = text.split('|');
    expect(field.value).toBe(before + selected + (after ?? ''));
    field.setSelectionRange(before.length, before.length + (after === undefined ? 0 : selected.length));
    values = [];
  };
  /** Like with the keyboard: the browser changes the field and sends the events. */
  const type = (text: string) => [...text].forEach(key => document.execCommand('insertText', false, key));
  const erase = (times = 1) => Array.from({ length: times }).forEach(() => document.execCommand('delete'));
  const eraseForward = (times = 1) => Array.from({ length: times }).forEach(() => document.execCommand('forwardDelete'));
  const paste = (text: string) => document.execCommand('insertText', false, text);
  const press = (init: KeyboardEventInit) => field.dispatchEvent(new KeyboardEvent('keydown', { ...init, cancelable: true }));
  /** The browser changes the field by itself. */
  const fill = (text: string) => {
    field.value = text;
    field.dispatchEvent(new InputEvent('input'));
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(TestInputNumberHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
    field = fixture.nativeElement.querySelector('input');
    field.focus();
    values = [];
    host.control.valueChanges.subscribe(value => values.push(value));
  });

  describe('value of the control', () => {
    it('should be shown with its format, and stay as it is', () => {
      const cases: [unknown, string][] = [
        [50, '$50.00'], [0, '$0.00'], [-1234567.891, '-$1,234,567.891'], [0.123456789, '$0.123456789'], ['12.5', '$12.50'],
        [null, ''], [undefined, ''], ['', ''], ['abc', ''],
      ];

      cases.forEach(([value, text]) => {
        host.control.setValue(value);
        expect(field.value).toBe(text);
        field.dispatchEvent(new Event('blur'));
        expect(host.control.value).toBe(value);
      });
      expect(host.control.dirty).toBeFalse();
    });

    it('should always be a number or null, and change only when the number does', () => {
      type('-12.50');
      expect(shown()).toBe('-$12.50|');
      expect(values).toEqual([-1, -12, -12.5]);
      expect(host.control.dirty).toBeTrue();

      start(null, '|');
      type('-');
      expect([shown(), host.control.value]).toEqual(['-|', null]);
      field.dispatchEvent(new Event('blur'));
      expect([field.value, host.control.value]).toEqual(['', null]);
    });
  });

  describe('writing', () => {
    it('should keep the cursor after what is written, also when a comma appears', () => {
      const steps = [...'1234567'].map(key => {
        type(key);
        return shown();
      });

      expect(steps).toEqual(['$1|.00', '$12|.00', '$123|.00', '$1,234|.00', '$12,345|.00', '$123,456|.00', '$1,234,567|.00']);
    });

    it('should write in the middle of the number', () => {
      start(1234, '$1,2|34.00');
      type('9');
      expect([shown(), host.control.value]).toEqual(['$12,9|34.00', 12934]);
    });

    it('should go over the point and replace the decimals, up to 9', () => {
      type('1.');
      expect(shown()).toBe('$1.|00');
      type('5');
      expect([shown(), host.control.value]).toEqual(['$1.5|0', 1.5]);
      type('234567891');
      expect([shown(), host.control.value]).toEqual(['$1.523456789|', 1.523456789]);
    });

    it('should start with the point', () => {
      type('.5');
      expect([shown(), host.control.value]).toEqual(['$0.5|0', 0.5]);
    });

    it('should take out the zeros at the start', () => {
      start(0, '$0|.00');
      type('5');
      expect([shown(), host.control.value]).toEqual(['$5|.00', 5]);
    });

    it('should only take the minus sign at the start, once', () => {
      start(5, '$|5.00');
      type('-');
      expect([shown(), host.control.value]).toEqual(['-$|5.00', -5]);
      type('-');
      expect([shown(), host.control.value]).toEqual(['-$|5.00', -5]);

      start(5, '$5|.00');
      type('-');
      expect([shown(), host.control.value]).toEqual(['$5|.00', 5]);
    });

    it('should write after the sign, even with the cursor before it', () => {
      start(-5, '|-$5.00');
      type('1');
      expect([shown(), host.control.value]).toEqual(['-$1|5.00', -15]);
    });

    it('should replace what is selected', () => {
      start(50, '|$50.00|');
      type('7');
      expect([shown(), host.control.value]).toEqual(['$7|.00', 7]);

      start(1234.56, '$1,|234.5|6');
      type('9');
      expect([shown(), host.control.value]).toEqual(['$19|6.00', 196]);
    });

    it('should ignore what is not part of a number', () => {
      start(5, '$5|.00');
      type('a,$ e');
      expect([shown(), values]).toEqual(['$5|.00', []]);
    });

    it('should write a point with the one of the numeric keyboard, which can be a comma', () => {
      type('1');
      press({ key: ',', code: 'NumpadDecimal' });
      type('5');
      expect([shown(), host.control.value]).toEqual(['$1.5|0', 1.5]);
    });

    it('should add or take one with the arrows', () => {
      press({ key: 'ArrowUp' });
      expect([field.value, host.control.value]).toEqual(['$1.00', 1]);

      start(0.1, '$0|.10');
      press({ key: 'ArrowDown' });
      expect([shown(), host.control.value]).toEqual(['-$0|.90', -0.9]);

      start(999.5, '$999|.50');
      press({ key: 'ArrowUp' });
      expect([shown(), host.control.value]).toEqual(['$1,000|.50', 1000.5]);
    });
  });

  describe('deleting', () => {
    it('should leave null when everything is deleted', () => {
      start(1234.5, '|$1,234.50|');
      erase();
      expect([shown(), host.control.value]).toEqual(['|', null]);
    });

    it('should go back one by one until it is empty', () => {
      start(12.5, '$12.50|');
      const steps = Array.from({ length: 5 }, () => {
        erase();
        return [shown(), host.control.value];
      });

      expect(steps).toEqual([['$12.5|0', 12.5], ['$12.|00', 12], ['$12|.00', 12], ['$1|.00', 1], ['|', null]]);
    });

    it('should take out the decimals that are not always there', () => {
      start(1.2345, '$1.2345|');
      erase(2);
      expect([shown(), host.control.value]).toEqual(['$1.23|', 1.23]);
    });

    it('should keep the cursor in its place when a comma disappears', () => {
      start(1234, '$1,|234.00');
      erase();
      expect([shown(), host.control.value]).toEqual(['$|234.00', 234]);

      start(1234, '$1,2|34.00');
      erase();
      expect([shown(), host.control.value]).toEqual(['$1|34.00', 134]);
    });

    it('should keep the decimals when the last digit before them is deleted', () => {
      start(5.25, '$5|.25');
      erase();
      expect([shown(), host.control.value]).toEqual(['$0|.25', 0.25]);
      type('7');
      expect([shown(), host.control.value]).toEqual(['$7|.25', 7.25]);
    });

    it('should delete the sign', () => {
      start(-5, '-$|5.00');
      erase();
      expect([shown(), host.control.value]).toEqual(['$|5.00', 5]);
    });

    it('should delete forward', () => {
      start(1234.5, '$1|,234.50');
      eraseForward();
      expect([shown(), host.control.value]).toEqual(['$1|34.50', 134.5]);
      eraseForward(3);
      expect([shown(), host.control.value]).toEqual(['$1.|50', 1.5]);
      eraseForward();
      expect([shown(), host.control.value]).toEqual(['$1.0|0', 1]);
    });

    it('should delete more than one character at once, as with a word', () => {
      start(1234.56, '$|1,2|34.56');
      erase();
      expect([shown(), host.control.value]).toEqual(['$|34.56', 34.56]);

      start(12.5, '$|12|.50');
      erase();
      expect([shown(), host.control.value]).toEqual(['$0|.50', 0.5]);
    });

    it('should do nothing when there is nothing to delete', () => {
      start(5, '$|5.00');
      erase();
      expect([shown(), values]).toEqual(['$|5.00', []]);

      start(5, '$5.00|');
      eraseForward();
      expect([shown(), values]).toEqual(['$5.00|', []]);
    });
  });

  describe('pasting', () => {
    it('should take a number, with or without format', () => {
      const cases: [string, string, number][] = [
        ['1234.5', '$1,234.5|0', 1234.5], ['$1,234.56', '$1,234.56|', 1234.56], [' -$1,234 \n', '-$1,234|.00', -1234],
        ['−5', '-$5|.00', -5], ['.5', '$0.5|0', 0.5], ['1.9999999999', '$2|.00', 2],
      ];

      cases.forEach(([text, result, value]) => {
        start(99, '|$99.00|');
        paste(text);
        expect([shown(), host.control.value]).toEqual([result, value]);
      });
    });

    it('should go where the cursor is', () => {
      start(15, '$1|5.00');
      paste('234');
      expect([shown(), host.control.value]).toEqual(['$12,34|5.00', 12345]);
    });

    it('should ignore what is not a number, or does not fit', () => {
      ['abc', '1.2.3', '5-3', '€5'].forEach(text => {
        start(5, '|$5.00|');
        paste(text);
        expect([field.value, values]).toEqual(['$5.00', []]);
      });

      start(5, '$5|.00');
      paste('1.5');
      expect([shown(), values]).toEqual(['$5|.00', []]);
    });
  });

  describe('changes made by the browser', () => {
    it('should give them the format', () => {
      fill('1234.5');
      expect([field.value, host.control.value]).toEqual(['$1,234.50', 1234.5]);

      fill('');
      expect([field.value, host.control.value]).toEqual(['', null]);
    });

    it('should go back when they are not a number', () => {
      start(5, '$5|.00');
      fill('$5abc.00');
      expect([field.value, values]).toEqual(['$5.00', []]);
    });

    it('should wait for the keyboards that compose the text', () => {
      field.dispatchEvent(new CompositionEvent('compositionstart'));
      field.value = '12';
      field.dispatchEvent(new InputEvent('input', { isComposing: true }));
      expect(field.value).toBe('12');

      field.dispatchEvent(new CompositionEvent('compositionend'));
      expect([field.value, host.control.value]).toEqual(['$12.00', 12]);
    });
  });

  it('should show the final format and mark the control as touched when it loses the focus', () => {
    type('1.500');
    expect(field.value).toBe('$1.500');
    expect(host.control.touched).toBeFalse();

    field.dispatchEvent(new Event('blur'));
    expect([field.value, host.control.value, host.control.touched]).toEqual(['$1.50', 1.5, true]);
  });

  it('should follow the control when it is disabled', () => {
    host.control.disable();
    expect(field.disabled).toBeTrue();
    host.control.enable();
    expect(field.disabled).toBeFalse();
  });

  it('should change the format when the currency or the language do', () => {
    host.control.setValue(1234.5);
    host.currency.set('EUR');
    host.locale.set('de-DE');
    fixture.detectChanges();
    expect(field.value.replace(/\s/g, ' ')).toBe('1.234,50 €');

    field.setSelectionRange(5, 5);
    type('6,7');
    expect([shown().replace(/\s/g, ' '), host.control.value]).toEqual(['12.346,7|0 €', 12346.7]);
  });

  it('should tell screen readers its number', () => {
    host.control.setValue(1234.5);
    fixture.detectChanges();
    expect([field.getAttribute('role'), field.getAttribute('aria-valuenow'), field.inputMode]).toEqual(['spinbutton', '1234.5', 'decimal']);

    host.control.setValue(null);
    fixture.detectChanges();
    expect(field.hasAttribute('aria-valuenow')).toBeFalse();
  });
});
