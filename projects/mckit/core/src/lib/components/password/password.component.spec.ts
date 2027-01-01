import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MCPasswordComponent } from './password.component';

@Component({
  imports: [MCPasswordComponent, ReactiveFormsModule],
  template: `
    <form (submit)="submits.push('form')">
      <label for="secret">Secret</label>
      <mc-password inputId="secret" inputClass="mc-input-text-icon" name="secret" placeholder="Your secret" autocomplete="new-password"
        [formControl]="control" [feedback]="feedback()" [weakLabel]="weakLabel()" (keyup.enter)="submits.push('enter')" />
    </form>`,
  // It is measured without waiting for the panel to open.
  styles: '::ng-deep .mc-password-panel, ::ng-deep .mc-password-meter-bar { animation: none !important; transition: none !important; }',
})
class TestPasswordHostComponent {
  readonly control = new FormControl('', Validators.required);
  readonly feedback = signal(false);
  readonly weakLabel = signal<string | undefined>(undefined);
  readonly submits: string[] = [];
}

describe('MCPasswordComponent', () => {
  let fixture: ComponentFixture<TestPasswordHostComponent>;
  let host: TestPasswordHostComponent;
  let element: HTMLElement;
  let field: HTMLInputElement;
  let toggle: HTMLButtonElement;

  const panel = () => element.querySelector<HTMLElement>('.mc-password-panel');
  /** Its text, how many thirds are filled, and their color. */
  const meter = () => {
    const bar = panel()!.querySelector<HTMLElement>('.mc-password-meter-bar')!;
    const thirds = Math.round(3 * bar.offsetWidth / bar.parentElement!.offsetWidth);
    return [panel()!.querySelector('.mc-password-text')!.textContent, thirds, getComputedStyle(bar).backgroundColor];
  };
  const type = (value: string) => {
    field.value = value;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
  };
  const send = (target: HTMLElement, event: Event) => {
    target.dispatchEvent(event);
    fixture.detectChanges();
  };
  const styles = (target: HTMLElement, ...names: string[]) => names.map(name => getComputedStyle(target).getPropertyValue(name));

  beforeEach(() => {
    fixture = TestBed.createComponent(TestPasswordHostComponent);
    host = fixture.componentInstance;
    element = fixture.nativeElement;
    element.style.cssText = 'position: fixed; top: 100px; left: 0; width: 300px; --p-inputtext-transition-duration: 0s;';
    fixture.detectChanges();
    field = element.querySelector('input')!;
    toggle = element.querySelector('button')!;
  });

  describe('field', () => {
    it('should be one that labels and password managers recognize', () => {
      expect(element.querySelector('label')!.control).toBe(field);
      expect([field.type, field.name, field.placeholder, field.autocomplete]).toEqual(['password', 'secret', 'Your secret', 'new-password']);
    });

    it('should show the value of the control, and give it what is written', () => {
      host.control.setValue('one');
      fixture.detectChanges();
      expect(field.value).toBe('one');

      type('two');
      expect([host.control.value, host.control.dirty]).toEqual(['two', true]);

      host.control.reset();
      fixture.detectChanges();
      expect([field.value, host.control.dirty]).toEqual(['', false]);
    });

    it('should mark the control as touched when it loses the focus', () => {
      send(field, new Event('focus'));
      expect(host.control.touched).toBeFalse();

      send(field, new Event('blur'));
      expect(host.control.touched).toBeTrue();
    });

    it('should follow the control when it is disabled', () => {
      host.control.disable();
      fixture.detectChanges();
      expect(field.disabled).toBeTrue();

      host.control.enable();
      fixture.detectChanges();
      expect(field.disabled).toBeFalse();
    });

    it('should show the error only once something was written', () => {
      expect([host.control.invalid, field.getAttribute('aria-invalid')]).toEqual([true, null]);

      type('a');
      type('');
      expect([field.getAttribute('aria-invalid'), ...styles(field, 'border-top-color')]).toEqual(['true', 'rgb(248, 113, 113)']);

      type('a');
      expect(field.getAttribute('aria-invalid')).toBeNull();
    });

    it('should leave room for the button and for what its classes say', () => {
      expect(styles(field, 'padding-left', 'padding-right')).toEqual(['34px', '34px']);

      element.style.cssText += '--p-form-field-padding-x: 20px; --p-icon-size: 10px;';
      expect(styles(field, 'padding-right')).toEqual(['50px']);
      expect(toggle.offsetWidth).toBe(50);
    });
  });

  describe('button that shows the password', () => {
    it('should show and hide it, and say what it does', () => {
      const look = () => [field.type, toggle.getAttribute('aria-label'), field.value];
      const icon = () => toggle.querySelector('path')!.getAttribute('d');
      type('secret');
      const eye = icon();
      expect(look()).toEqual(['password', 'Show password', 'secret']);

      send(toggle, new MouseEvent('click', { bubbles: true }));
      expect(look()).toEqual(['text', 'Hide password', 'secret']);
      expect(icon()).not.toBe(eye);

      send(toggle, new MouseEvent('click', { bubbles: true }));
      expect(look()).toEqual(['password', 'Show password', 'secret']);
    });

    it('should be reachable with the keyboard, and not send the form', () => {
      toggle.focus();
      expect(document.activeElement).toBe(toggle);

      toggle.click();
      send(toggle, new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
      expect(host.submits).toEqual([]);

      send(field, new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
      expect(host.submits).toEqual(['enter']);
    });

    it('should be at the end of the field, as high as it', () => {
      const [ofField, ofButton] = [field, toggle].map(target => target.getBoundingClientRect());

      expect([ofButton.top, ofButton.right, ofButton.height]).toEqual([ofField.top, ofField.right, ofField.height]);
      expect(styles(toggle, 'color', 'background-color', 'border-top-width')).toEqual(['rgb(148, 163, 184)', 'rgba(0, 0, 0, 0)', '0px']);
    });
  });

  describe('strength', () => {
    beforeEach(() => {
      host.feedback.set(true);
      fixture.detectChanges();
    });

    it('should only be there when it is asked for', () => {
      host.feedback.set(false);
      send(field, new Event('focus'));
      type('secret');

      expect(panel()).toBeNull();
    });

    it('should be there while the field has the focus, until Escape is pressed', () => {
      expect(panel()).toBeNull();

      send(field, new Event('focus'));
      expect(panel()).not.toBeNull();

      send(field, new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(panel()).toBeNull();

      type('a');
      expect(panel()).not.toBeNull();

      send(field, new Event('blur'));
      expect(panel()).toBeNull();
    });

    it('should tell how strong the password is', () => {
      send(field, new Event('focus'));
      expect(meter()).toEqual(['Enter a password', 0, 'rgba(0, 0, 0, 0)']);

      const weak = ['Weak', 1, 'rgb(239, 68, 68)'];
      const medium = ['Medium', 2, 'rgb(245, 158, 11)'];
      const strong = ['Strong', 3, 'rgb(34, 197, 94)'];
      const cases: [string, (string | number)[]][] = [
        ['a', weak], ['abcdefghijk', weak], ['abc12', weak], ['!!!!!!!!!!', weak],
        ['abc123', medium], ['ABC123', medium], ['abcDEF', medium], ['Abc1234', medium],
        ['Abc12345', strong], ['Abc-1234', strong],
      ];
      cases.forEach(([password, expected]) => {
        type(password);
        expect(meter()).withContext(password).toEqual(expected);
      });
    });

    it('should follow a password that the application writes', () => {
      send(field, new Event('focus'));
      host.control.setValue('Abc12345');
      fixture.detectChanges();

      expect(meter()[0]).toBe('Strong');
    });

    it('should have the texts of the application', () => {
      host.weakLabel.set('Débil');
      send(field, new Event('focus'));
      type('a');

      expect(meter()[0]).toBe('Débil');
    });

    it('should go below the field, or above when there is no room', async () => {
      const gaps = async () => {
        send(field, new Event('focus'));
        await fixture.whenStable();
        const [ofField, ofPanel] = [field, panel()!].map(target => target.getBoundingClientRect());
        const found = [ofPanel.top - ofField.bottom, ofField.top - ofPanel.bottom, ofPanel.width - ofField.width].map(Math.round);
        send(field, new Event('blur'));
        return found;
      };
      const [below, , wider] = await gaps();
      expect([below, wider]).toEqual([2, 0]);

      element.style.top = 'auto';
      element.style.bottom = '5px';
      const [, above] = await gaps();
      expect(above).toBe(2);
    });

    it('should have its own look, in light and dark mode, and follow the theme of the application', () => {
      send(field, new Event('focus'));
      const look = () => styles(panel()!, 'background-color', 'color', 'border-top-color', 'padding-top', 'border-top-left-radius');
      expect(look()).toEqual(['rgb(255, 255, 255)', 'rgb(51, 65, 85)', 'rgb(226, 232, 240)', '10px', '6px']);

      element.style.colorScheme = 'dark';
      expect(look().slice(0, 3)).toEqual(['rgb(24, 24, 27)', 'rgb(255, 255, 255)', 'rgb(63, 63, 70)']);

      element.style.cssText += '--p-overlay-popover-color: rgb(1, 1, 1); --p-password-overlay-background: rgb(2, 2, 2); --p-password-strength-weak-background: rgb(3, 3, 3);';
      type('a');
      expect([...look().slice(0, 2), meter()[2]]).toEqual(['rgb(2, 2, 2)', 'rgb(1, 1, 1)', 'rgb(3, 3, 3)']);
    });
  });

  it('should work without a form', () => {
    const alone = TestBed.createComponent(MCPasswordComponent);
    alone.detectChanges();
    const input: HTMLInputElement = alone.nativeElement.querySelector('input');

    expect([input.type, input.disabled, input.getAttribute('aria-invalid'), input.id]).toEqual(['password', false, null, '']);
  });
});
