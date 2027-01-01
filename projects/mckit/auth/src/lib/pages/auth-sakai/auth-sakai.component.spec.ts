import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { MCAuthSakaiComponent, MCAuthSakaiConfig } from './auth-sakai.component';
import { MCAuthSakaiSocialComponent } from '../auth-sakai-only-social/auth-sakai-only-social.component';

describe('MCAuthSakaiComponent', () => {
  let component: MCAuthSakaiComponent;
  let fixture: ComponentFixture<MCAuthSakaiComponent>;
  const mockConfig: MCAuthSakaiConfig = {
    title: 'Sign in to Sakai',
    subtitle: 'Welcome',
    logo: 'https://example.com/logo.png',
    resetPassword: 'Forgot password?'
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MCAuthSakaiComponent],
      providers: [provideNoopAnimations()]
    }).compileComponents();

    fixture = TestBed.createComponent(MCAuthSakaiComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('config', mockConfig);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have the text field of MC Kit for the email', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input[name="email"]');
    const { borderTopWidth, paddingLeft } = getComputedStyle(input);

    expect([input.classList.contains('mc-input-text'), input.classList.contains('p-inputtext')]).toEqual([true, false]);
    expect([borderTopWidth, paddingLeft]).toEqual(['1px', '10px']);
  });

  it('should emit submit when form is valid', () => {
    const submitSpy = spyOn(component.submit, 'emit');
    component.setEmailValue('sakai@example.com');
    component.group.get('password')?.setValue('secret');

    component.onClickSubmit();
    expect(submitSpy).toHaveBeenCalledWith(
      jasmine.objectContaining({ email: 'sakai@example.com', password: 'secret' })
    );
  });

  it('should emit action when onAction is called', () => {
    const actionSpy = spyOn(component.action, 'emit');
    component.onAction('forgot-password');
    expect(actionSpy).toHaveBeenCalledWith('forgot-password');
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

  describe('buttons', () => {
    const element = (): HTMLElement => fixture.nativeElement;
    const forgot = (): HTMLButtonElement | null => element().querySelector('button.button-forgot-password');
    const submit = (): HTMLButtonElement | undefined =>
      Array.from(element().querySelectorAll('button')).find((button) => button.textContent?.trim() === 'Log in');
    const fillForm = (): void => {
      component.group.setValue({ email: 'sakai@example.com', password: 'secret' });
      fixture.detectChanges();
    };

    it('should be plain HTML buttons that do not send the form by themselves', () => {
      expect(element().querySelector('p-button')).toBeNull();
      expect([forgot()?.type, submit()?.type]).toEqual(['button', 'button']);
    });

    it('should emit the action of the forgotten password when its button is clicked', () => {
      const actionSpy = spyOn(component.action, 'emit');

      expect(forgot()?.textContent?.trim()).toBe('Forgot password?');
      forgot()?.click();

      expect(actionSpy).toHaveBeenCalledOnceWith('forgot-password');
    });

    it('should send the form once, and show that it is loading, when the submit button is clicked', () => {
      const submitSpy = spyOn(component.submit, 'emit');
      expect(submit()?.disabled).toBeTrue();

      fillForm();
      expect(submit()?.disabled).toBeFalse();
      expect(submit()?.querySelector('svg')).toBeNull();

      submit()?.click();
      fixture.detectChanges();
      submit()?.click();

      expect(submitSpy).toHaveBeenCalledTimes(1);
      expect(submit()?.disabled).toBeTrue();

      const { width, fill, animationName } = getComputedStyle(submit()!.querySelector('svg')!);
      expect([width, fill]).toEqual(['14px', 'none']);
      expect(animationName).toContain('mc-button-turn');
    });

    it('should have a large submit button as wide as the form without the Tailwind of the application', () => {
      fillForm();
      const button = submit()!;
      const { backgroundColor, fontSize, height } = getComputedStyle(button);

      expect({ backgroundColor, fontSize, height }).toEqual({ backgroundColor: 'rgb(16, 185, 129)', fontSize: '16px', height: '42px' });
      expect(button.offsetWidth).toBe(button.parentElement!.offsetWidth);
      expect(getComputedStyle(forgot()!).color).toBe('rgb(16, 185, 129)');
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
      expect([field().type, field().name, field().autocomplete, field().placeholder]).toEqual(['password', 'password', 'current-password', 'Password']);
      expect(fixture.nativeElement.querySelector('label[for="password1"]').control).toBe(field());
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

describe('MCAuthSakaiSocialComponent', () => {
  let component: MCAuthSakaiSocialComponent;
  let fixture: ComponentFixture<MCAuthSakaiSocialComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MCAuthSakaiSocialComponent],
      providers: [provideNoopAnimations()]
    }).compileComponents();

    fixture = TestBed.createComponent(MCAuthSakaiSocialComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('config', {
      title: 'Social Login',
      subtitle: 'Welcome',
      logo: 'https://example.com/logo.png'
    });
    fixture.detectChanges();
  });

  it('should create and emit submit and action', () => {
    expect(component).toBeTruthy();
    const submitSpy = spyOn(component.submit, 'emit');
    const actionSpy = spyOn(component.action, 'emit');

    component.onSubmit({ email: 'a@b.com', password: '123' });
    expect(submitSpy).toHaveBeenCalledWith({ email: 'a@b.com', password: '123' });

    component.onAction('google');
    expect(actionSpy).toHaveBeenCalledWith('google');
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
});
