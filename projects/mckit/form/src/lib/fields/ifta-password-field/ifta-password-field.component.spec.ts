import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { IftaPasswordField, IftaPasswordFieldComponent } from './ifta-password-field.component';

describe('IftaPasswordFieldComponent', () => {
  let component: IftaPasswordFieldComponent;
  let fixture: ComponentFixture<IftaPasswordFieldComponent>;
  let control: UntypedFormControl;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IftaPasswordFieldComponent],
      providers: [provideNoopAnimations()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(IftaPasswordFieldComponent);
    component = fixture.componentInstance;

    const field = IftaPasswordField.init('password', 'Password', {
      extra: { feedback: false }
    });
    control = new UntypedFormControl('');
    const group = new UntypedFormGroup({ password: control });

    fixture.componentRef.setInput('field', field);
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('group', group);
    fixture.detectChanges();
  });

  it('should create and generate random password on generatePassword()', () => {
    expect(component).toBeTruthy();
    expect(control.value).toBe('');

    component.generatePassword();
    expect(control.value.length).toBe(16);
    expect(control.dirty).toBeTrue();
  });

  describe('button that generates a password', () => {
    const button = (): HTMLButtonElement => fixture.nativeElement.querySelector('button[title]');

    it('should be plain HTML, with its name and its icon, and not send the form that contains it', () => {
      expect(fixture.nativeElement.querySelector('p-button')).toBeNull();
      expect([button().type, button().getAttribute('aria-label'), button().textContent?.trim()]).toEqual(['button', 'Generate password', '']);
      expect([button().firstElementChild?.className, button().firstElementChild?.getAttribute('aria-hidden')]).toEqual(['mc-button-icon pi pi-sync', 'true']);
    });

    it('should say what it does under the mouse', () => {
      expect(button().title).toBe('Generate password');
    });

    it('should write a new password in the field each time', () => {
      button().click();
      const first: string = control.value;
      button().click();

      expect([first.length, control.value.length, control.dirty]).toEqual([16, 16, true]);
      expect(control.value).not.toBe(first);
    });

    it('should stay at the top of the row, as high as the other buttons, also without the Tailwind of the application', () => {
      const row = button().parentElement!;
      row.style.cssText = 'display: flex; height: 60px';

      expect(button().classList.contains('self-start')).toBeTrue();
      expect([getComputedStyle(button()).height, button().offsetTop - row.offsetTop]).toEqual(['35px', 0]);
    });

    it('should keep its width when the row is too narrow, also without the Tailwind of the application', () => {
      button().parentElement!.style.cssText = 'display: flex; width: 20px';

      expect(getComputedStyle(button()).width).toBe('36px');
    });

    it('should have its look without the theme and the Tailwind of the application', () => {
      const { backgroundColor, color, cursor, height, width } = getComputedStyle(button());

      expect([backgroundColor, color, width, height, cursor]).toEqual(['rgb(241, 245, 249)', 'rgb(71, 85, 105)', '36px', '35px', 'pointer']);
    });

    it('should follow the theme of the application', () => {
      fixture.nativeElement.style.cssText = '--p-button-transition-duration: 0s; --p-button-secondary-background: rgb(1, 1, 1); --p-button-icon-only-width: 40px;';
      const { backgroundColor, width } = getComputedStyle(button());

      expect([backgroundColor, width]).toEqual(['rgb(1, 1, 1)', '40px']);
    });
  });

  describe('password', () => {
    const password = (): HTMLElement => fixture.nativeElement.querySelector('mc-password');
    const input = (): HTMLInputElement => password().querySelector('input')!;
    const setExtra = (extra: object): void => {
      fixture.componentRef.setInput('field', IftaPasswordField.init('password', 'Password', { extra }));
      fixture.detectChanges();
      input().dispatchEvent(new Event('focus'));
      fixture.detectChanges();
    };

    it('should be the field of MC Kit, as wide as its row, with its label and the room for it', () => {
      expect(fixture.nativeElement.querySelector('p-password')).toBeNull();
      expect(fixture.nativeElement.querySelector('label').control).toBe(input());
      expect(getComputedStyle(input()).paddingTop).toBe('18px');
      expect([input().offsetWidth, password().offsetWidth]).toEqual([password().offsetWidth, password().parentElement!.offsetWidth]);
    });

    it('should write in the control, and show the password that is generated', () => {
      input().value = 'secret';
      input().dispatchEvent(new Event('input'));
      expect(control.value).toBe('secret');

      component.generatePassword();
      fixture.detectChanges();
      expect(input().value).toBe(control.value);
    });

    it('should tell how strong the password is only when it is asked for, with the texts of the configuration', () => {
      setExtra({});
      expect(password().querySelector('.mc-password-panel')).toBeNull();

      setExtra({ feedback: true });
      expect(password().querySelector('.mc-password-text')?.textContent).toBe('Enter a password');

      setExtra({ feedback: true, promptLabel: 'Escribí una contraseña' });
      expect(password().querySelector('.mc-password-text')?.textContent).toBe('Escribí una contraseña');
    });

    it('should also read the options of a field that is not made with init', () => {
      const field = IftaPasswordField.init('password', 'Password');
      field.config.extra = { feedback: true };
      fixture.componentRef.setInput('field', field);
      input().dispatchEvent(new Event('focus'));
      fixture.detectChanges();

      expect(password().querySelector('.mc-password-panel')).not.toBeNull();
    });
  });
});
