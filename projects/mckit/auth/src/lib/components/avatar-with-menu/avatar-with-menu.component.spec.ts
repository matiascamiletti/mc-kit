import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Menu } from 'primeng/menu';
import { of } from 'rxjs';
import { AvatarWithMenuComponent, MCAvatarWithMenu } from './avatar-with-menu.component';
import { MCAuthenticationService } from '../../services/authentication.service';
import { MCUser } from '../../entities/mc-user';

describe('AvatarWithMenuComponent', () => {
  let component: AvatarWithMenuComponent;
  let fixture: ComponentFixture<AvatarWithMenuComponent>;
  let authServiceSpy: jasmine.SpyObj<MCAuthenticationService>;

  /** The user arrives after the first render, so it takes another one to see it. */
  const render = (): HTMLElement => {
    fixture.detectChanges();
    return fixture.nativeElement;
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
        provideNoopAnimations(),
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
        const toggle = spyOn(fixture.debugElement.query(By.directive(Menu)).componentInstance, 'toggle');
        (avatarEl.firstElementChild as HTMLElement).click();
        expect(toggle).toHaveBeenCalledTimes(1);
        expect(toggle.calls.first().args[0]).toBeInstanceOf(MouseEvent);
      });
    });
  });

  it('should not render avatar when user is undefined', () => {
    component.user.set(undefined);
    fixture.detectChanges();

    const avatarEl = fixture.nativeElement.querySelector('mc-avatar');
    expect(avatarEl).toBeNull();
  });
});
