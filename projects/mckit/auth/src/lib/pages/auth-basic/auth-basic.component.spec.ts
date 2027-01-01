import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { MCAuthBasicComponent, MCAuthBasicConfig } from './auth-basic.component';
import { MCAuthModel } from '../../entities/mc-auth-model';

describe('MCAuthBasicComponent', () => {
  let component: MCAuthBasicComponent;
  let fixture: ComponentFixture<MCAuthBasicComponent>;
  const mockConfig: MCAuthBasicConfig = {
    title: 'Welcome Back',
    subtitle: 'Sign in to continue',
    emailPlaceholder: 'Enter email',
    passwordPlaceholder: 'Enter password',
    submitButton: 'Sign In',
    resetPassword: 'Forgot password?',
    resetPasswordLink: '/forgot',
    register: 'Create account',
    registerLink: '/register'
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MCAuthBasicComponent],
      providers: [provideRouter([]), provideNoopAnimations()]
    }).compileComponents();

    fixture = TestBed.createComponent(MCAuthBasicComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('config', mockConfig);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not emit submit if form is invalid', () => {
    const submitSpy = spyOn(component.submit, 'emit');
    component.onClickSubmit();
    expect(submitSpy).not.toHaveBeenCalled();
    expect(component.isSending()).toBeFalse();
  });

  it('should emit submit model and set loading when form is valid', () => {
    const submitSpy = spyOn(component.submit, 'emit');
    component.setEmailValue('user@example.com');
    component.group.get('password')?.setValue('password123');

    component.onClickSubmit();

    expect(component.isSending()).toBeTrue();
    expect(submitSpy).toHaveBeenCalledWith(
      jasmine.objectContaining({
        email: 'user@example.com',
        password: 'password123'
      } as Partial<MCAuthModel>)
    );
  });

  it('should not emit submit if already sending', () => {
    const submitSpy = spyOn(component.submit, 'emit');
    component.setEmailValue('user@example.com');
    component.group.get('password')?.setValue('password123');
    component.showLoading();

    component.onClickSubmit();
    expect(submitSpy).not.toHaveBeenCalled();
  });

  it('should manage messages and loading state', () => {
    component.showSuccessMessage('Logged in!');
    expect(component.messages()).toEqual([{ severity: 'success', text: 'Logged in!' }]);

    component.showErrorMessage('Invalid credentials');
    expect(component.messages()).toEqual([{ severity: 'error', text: 'Invalid credentials' }]);

    component.clearMessages();
    expect(component.messages()).toEqual([]);

    component.showLoading();
    expect(component.isSending()).toBeTrue();
    component.hideLoading();
    expect(component.isSending()).toBeFalse();
  });

  it('should show its messages with the component of MC Kit, in order and with their severity', () => {
    component.messages.set([
      { severity: 'error', text: 'Invalid credentials' },
      { severity: 'contrast', text: 'Under maintenance' },
      { severity: undefined, text: 'Try again' },
    ]);
    fixture.detectChanges();

    const messages: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('mc-message'));
    expect(fixture.nativeElement.querySelector('p-message')).toBeNull();
    expect(messages.map((message) => message.textContent?.trim())).toEqual(['Invalid credentials', 'Under maintenance', 'Try again']);
    expect(messages.map((message) => message.className.match(/mc-message-(?!enter)\w+/)?.[0])).toEqual(['mc-message-error', 'mc-message-contrast', 'mc-message-info']);
    expect(messages.map((message) => message.classList.contains('mt-4'))).toEqual([false, true, true]);
    expect(messages[0].getAttribute('role')).toBe('alert');
  });

  describe('card', () => {
    const card = (): HTMLElement => fixture.nativeElement.querySelector('.mc-card');
    const text = (selector: string): string | undefined => card().querySelector(selector)?.textContent?.trim();

    it('should be the one of MC Kit, with the title and the subtitle of the configuration', () => {
      expect(fixture.nativeElement.querySelector('p-card')).toBeNull();
      expect([text('.mc-card-title'), text('.mc-card-subtitle')]).toEqual(['Welcome Back', 'Sign in to continue']);

      fixture.componentRef.setInput('config', {});
      fixture.detectChanges();
      expect([text('.mc-card-title'), text('.mc-card-subtitle')]).toEqual(['Log in', 'Please enter your details']);
    });

    it('should have its own padding, and the form and the footer inside', () => {
      expect(getComputedStyle(card().querySelector('.mc-card-body')!).padding).toBe('40px');

      const form = card().querySelector('form')!.getBoundingClientRect();
      const footer = card().querySelector('.auth-footer')!;
      expect(footer.getBoundingClientRect().top).toBeCloseTo(form.bottom, 0);
      expect(getComputedStyle(footer).paddingTop).toBe('8px');
    });
  });

  describe('buttons', () => {
    const buttonWith = (text: string): HTMLButtonElement | undefined =>
      fixture.debugElement
        .queryAll(By.css('button'))
        .map((button): HTMLButtonElement => button.nativeElement)
        .find((button) => button.textContent?.trim() === text);
    const styleOf = (text: string): CSSStyleDeclaration => getComputedStyle(buttonWith(text)!);
    const fillForm = (): void => {
      component.group.setValue({ email: 'user@example.com', password: 'password123' });
      fixture.detectChanges();
    };
    const withCss = <T>(css: string, read: () => T): T => {
      const style = document.head.appendChild(document.createElement('style'));
      style.textContent = css;
      try {
        return read();
      } finally {
        style.remove();
      }
    };

    beforeEach(() => {
      spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    });

    it('should be plain HTML buttons that do not send the form by themselves', () => {
      const texts = ['Forgot password?', 'Sign In', 'Create account'];

      expect(fixture.nativeElement.querySelector('p-button')).toBeNull();
      expect(texts.map((text) => buttonWith(text)?.type)).toEqual(['button', 'button', 'button']);
    });

    it('should enable the submit button only when the form is valid', () => {
      expect(buttonWith('Sign In')?.disabled).toBeTrue();

      fillForm();
      expect(buttonWith('Sign In')?.disabled).toBeFalse();
    });

    it('should send the form once, and show that it is loading, when the submit button is clicked', () => {
      const submitSpy = spyOn(component.submit, 'emit');
      fillForm();
      expect(buttonWith('Sign In')?.querySelector('svg')).toBeNull();

      buttonWith('Sign In')?.click();
      fixture.detectChanges();
      buttonWith('Sign In')?.click();

      expect(submitSpy).toHaveBeenCalledTimes(1);
      expect(buttonWith('Sign In')?.disabled).toBeTrue();
      expect(buttonWith('Sign In')?.querySelector('svg')).not.toBeNull();

      component.hideLoading();
      fixture.detectChanges();
      expect(buttonWith('Sign In')?.disabled).toBeFalse();
      expect(buttonWith('Sign In')?.querySelector('svg')).toBeNull();
    });

    it('should go to the links of the configuration', () => {
      const visited = (): string[] =>
        (TestBed.inject(Router).navigateByUrl as jasmine.Spy).calls.allArgs().map(([url]) => String(url));

      buttonWith('Forgot password?')?.click();
      buttonWith('Create account')?.click();

      expect(visited()).toEqual(['/forgot', '/register']);
    });

    it('should have the default texts, and only the buttons that have a link', () => {
      fixture.componentRef.setInput('config', { resetPasswordLink: '/forgot', registerLink: '/register' });
      fixture.detectChanges();
      expect(['Reset Password', 'Log in', 'Don’t have an account? Register'].map((text) => !!buttonWith(text))).toEqual([true, true, true]);

      fixture.componentRef.setInput('config', {});
      fixture.detectChanges();
      expect(['Reset Password', 'Log in', 'Don’t have an account? Register'].map((text) => !!buttonWith(text))).toEqual([false, true, false]);
    });

    it('should have their look without the theme and the Tailwind of the application', () => {
      expect([styleOf('Sign In').opacity, styleOf('Sign In').cursor]).toEqual(['0.6', 'default']);

      fillForm();
      const { backgroundColor, color, display, height, cursor, opacity } = styleOf('Sign In');
      expect({ backgroundColor, color, display, height, cursor, opacity }).toEqual({
        backgroundColor: 'rgb(16, 185, 129)', color: 'rgb(255, 255, 255)', display: 'inline-flex', height: '35px', cursor: 'pointer', opacity: '1',
      });

      const links = ['Forgot password?', 'Create account'].map(styleOf);
      expect(links.map((link) => [link.backgroundColor, link.color, link.paddingRight])).toEqual([
        ['rgba(0, 0, 0, 0)', 'rgb(16, 185, 129)', '0px'],
        ['rgba(0, 0, 0, 0)', 'rgb(16, 185, 129)', '10px'],
      ]);
    });

    it('should show a ring that turns, of the color of the text, while it is loading', () => {
      fillForm();
      component.isSending.set(true);
      fixture.detectChanges();

      const { width, height, fill, stroke, animationName } = getComputedStyle(buttonWith('Sign In')!.querySelector('svg')!);
      expect({ width, height, fill, stroke }).toEqual({ width: '14px', height: '14px', fill: 'none', stroke: 'rgb(255, 255, 255)' });
      expect(animationName).toContain('mc-button-turn');
    });

    it('should follow the theme of the application', () => {
      const look = (): string[] => {
        const { backgroundColor, color, borderRadius } = styleOf('Sign In');
        return [backgroundColor, color, borderRadius, styleOf('Create account').color];
      };
      const general = '--p-button-transition-duration: 0s; --p-primary-color: rgb(1, 1, 1); --p-primary-contrast-color: rgb(2, 2, 2); --p-form-field-border-radius: 3px;';
      const own = '--p-button-primary-background: rgb(4, 4, 4); --p-button-primary-color: rgb(5, 5, 5); --p-button-border-radius: 6px; --p-button-link-color: rgb(7, 7, 7);';

      expect(withCss(`:root { ${general} }`, look)).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)', '3px', 'rgb(1, 1, 1)']);
      expect(withCss(`:root { ${general} ${own} }`, look)).toEqual(['rgb(4, 4, 4)', 'rgb(5, 5, 5)', '6px', 'rgb(7, 7, 7)']);
    });

    it('should let the CSS of the application change them', () => {
      fixture.nativeElement.classList.add('login');

      expect(withCss('.login button { border-radius: 20px; }', () => styleOf('Sign In').borderRadius)).toBe('20px');
    });
  });

  it('should have the text field of MC Kit for the email, with room for its icon', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input[name="email"]');
    const { borderTopWidth, paddingLeft } = getComputedStyle(input);

    expect([input.classList.contains('mc-input-text'), input.classList.contains('p-inputtext')]).toEqual([true, false]);
    expect([borderTopWidth, paddingLeft]).toEqual(['1px', '34px']);
  });

  it('should have an icon in each field, which does not cover the text and that screen readers skip', () => {
    const fields: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.mc-icon-field'));
    const icons = fields.map((field): HTMLElement => field.querySelector('.mc-icon-field-icon')!);

    expect(fixture.nativeElement.querySelector('p-iconfield, p-inputicon')).toBeNull();
    expect(icons.map((icon) => [icon.classList.contains('pi-envelope'), icon.classList.contains('pi-lock'), icon.getAttribute('aria-hidden')]))
      .toEqual([[true, false, 'true'], [false, true, 'true']]);
    expect(icons.map((icon) => [getComputedStyle(icon).position, getComputedStyle(icon).left])).toEqual([['absolute', '10px'], ['absolute', '10px']]);
    fields.forEach((field, index) => {
      const input = field.querySelector('input')!;
      const text = input.getBoundingClientRect().left + parseFloat(getComputedStyle(input).paddingLeft);
      expect(icons[index].getBoundingClientRect().right).toBeLessThanOrEqual(text);
    });
  });

  describe('password', () => {
    const field = (): HTMLInputElement => fixture.nativeElement.querySelector('mc-password input');
    const toggle = (): HTMLButtonElement => fixture.nativeElement.querySelector('mc-password button');
    const pressEnter = (element: HTMLElement): void => {
      element.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
    };

    it('should be the field of MC Kit, and one that password managers recognize', () => {
      expect(fixture.nativeElement.querySelector('p-password')).toBeNull();
      expect([field().type, field().name, field().autocomplete, field().placeholder]).toEqual(['password', 'password', 'current-password', 'Enter password']);
      expect(getComputedStyle(field()).paddingLeft).toBe('34px');
    });

    it('should send the form with Enter in the field, but not in the button that shows the password', () => {
      const submitSpy = spyOn(component.submit, 'emit');
      component.group.get('email')?.setValue('user@example.com');
      field().value = 'password123';
      field().dispatchEvent(new Event('input'));

      pressEnter(toggle());
      expect(submitSpy).not.toHaveBeenCalled();

      pressEnter(field());
      expect(submitSpy).toHaveBeenCalledOnceWith(jasmine.objectContaining({ email: 'user@example.com', password: 'password123' }));
    });
  });
});
