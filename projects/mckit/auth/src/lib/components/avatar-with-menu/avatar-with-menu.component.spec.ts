import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AvatarWithMenuComponent, MCAvatarWithMenu } from './avatar-with-menu.component';
import { MCAuthenticationService } from '../../services/authentication.service';
import { MCUser } from '../../entities/mc-user';

/** The items of PrimeNG, which applications may still have: they have to be valid without changing them. */
interface MenuItem {
  label?: string;
  icon?: string;
  command?(event: { originalEvent?: Event; item?: MenuItem; index?: number }): void;
  separator?: boolean;
  [key: string]: any;
}

describe('AvatarWithMenuComponent', () => {
  let component: AvatarWithMenuComponent;
  let fixture: ComponentFixture<AvatarWithMenuComponent>;
  let authServiceSpy: jasmine.SpyObj<MCAuthenticationService>;

  /** The user arrives after the first render, so it takes another one to see it. */
  const render = (): HTMLElement => {
    fixture.detectChanges();
    return fixture.nativeElement;
  };

  const button = (): HTMLElement => fixture.nativeElement.querySelector('button');
  const menu = () => document.querySelector<HTMLElement>('body > [role="menu"]:not(.mc-dropdown-menu-leave)');
  const items = () => Array.from(menu()!.querySelectorAll('[role="menuitem"]'), item => item.textContent!.trim());
  const press = (key: string) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    document.activeElement!.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('MCAuthenticationService', ['getUser']);
    const mockUser = new MCUser();
    mockUser.firstname = 'Jane';
    mockUser.lastname = 'Doe';
    authServiceSpy.getUser.and.returnValue(of(mockUser));

    await TestBed.configureTestingModule({
      imports: [AvatarWithMenuComponent],
      providers: [
        { provide: MCAuthenticationService, useValue: authServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AvatarWithMenuComponent);
    component = fixture.componentInstance;
    component.component = new MCAvatarWithMenu([{ label: 'Placeholder' }, { label: 'Logout' }]);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load user and update first menu item label', () => {
    expect(authServiceSpy.getUser).toHaveBeenCalled();
    expect(component.user()?.firstname).toBe('Jane');
    expect(component.items().length).toBe(2);
    expect(component.items()[0].label).toBe('Hi Jane');
  });

  it('should not set items if config items is empty', () => {
    component.items.set([]);
    component.component = new MCAvatarWithMenu([]);
    component.loadMenu();
    expect(component.items().length).toBe(0);
  });

  it('should render avatar with the initials when user has no photo', () => {
    const avatarEl = render().querySelector('mc-avatar')!;
    expect(avatarEl.textContent!.trim()).toBe('JD');
    expect(avatarEl.querySelector('img')).toBeNull();
  });

  it('should render avatar with photo when user has photo', () => {
    const userWithPhoto = new MCUser();
    userWithPhoto.firstname = 'Alice';
    userWithPhoto.lastname = 'Smith';
    userWithPhoto.photo = 'https://example.com/photo.jpg';
    component.user.set(userWithPhoto);
    fixture.detectChanges();

    const photoEl = fixture.nativeElement.querySelector('mc-avatar img');
    expect(photoEl.getAttribute('src')).toBe('https://example.com/photo.jpg');
    expect(photoEl.getAttribute('alt')).toBe('Alice');
  });

  [{ shown: 'the initials', photo: '' }, { shown: 'a photo', photo: 'data:,photo' }].forEach(({ shown, photo }) => {
    describe(`avatar with ${shown}`, () => {
      let avatarEl: HTMLElement;

      beforeEach(() => {
        component.user.set(Object.assign(new MCUser(), { firstname: 'Jane', lastname: 'Doe', photo }));
        avatarEl = render().querySelector('mc-avatar .topbar-avatar')!;
      });

      it('should be large and round, and invite to click', () => {
        const { width, borderRadius, cursor } = getComputedStyle(avatarEl);
        expect([width, borderRadius, cursor]).toEqual(['42px', '50%', 'pointer']);
      });

      it('should open and close the menu when it is clicked', () => {
        const target = avatarEl.firstElementChild as HTMLElement;
        target.click();
        fixture.detectChanges();
        expect(items()).toEqual(['Hi Jane', 'Logout']);
        expect([button().getAttribute('aria-expanded'), button().getAttribute('aria-controls')]).toEqual(['true', menu()!.id]);
        target.click();
        fixture.detectChanges();
        expect(menu()).toBeNull();
        expect([button().getAttribute('aria-expanded'), button().getAttribute('aria-controls')]).toEqual(['false', null]);
      });
    });
  });

  it('should open with the keyboard from a button with a name, and give the focus back', () => {
    render();
    expect([button().getAttribute('aria-label'), button().getAttribute('aria-haspopup'), button().tabIndex]).toEqual(['User menu', 'menu', 0]);
    for (const key of ['ArrowDown', 'ArrowUp']) {
      button().focus();
      const event = press(key);
      expect(event.defaultPrevented).toBeTrue();
      expect(document.activeElement).toBe(menu());
      press('Escape');
      expect(menu()).toBeNull();
      expect(document.activeElement).toBe(button());
    }
  });

  it('should take the items of PrimeNG and call the command of the one that is chosen', () => {
    const command = jasmine.createSpy();
    const primeItems: MenuItem[] = [{ label: 'Placeholder' }, { separator: true }, { label: 'Logout', icon: 'pi pi-sign-out', command }];
    component.component = new MCAvatarWithMenu(primeItems);
    component.loadMenu();
    render();
    button().click();
    fixture.detectChanges();
    expect(items()).toEqual(['Hi Jane', 'Logout']);
    menu()!.querySelectorAll<HTMLElement>('[role="menuitem"]')[1].click();
    fixture.detectChanges();
    expect(command).toHaveBeenCalledOnceWith({ originalEvent: jasmine.any(MouseEvent), item: primeItems[2] });
    expect(menu()).toBeNull();
  });

  it('should not render avatar when user is undefined', () => {
    component.user.set(undefined);
    fixture.detectChanges();

    const avatarEl = fixture.nativeElement.querySelector('mc-avatar');
    expect(avatarEl).toBeNull();
  });
});
