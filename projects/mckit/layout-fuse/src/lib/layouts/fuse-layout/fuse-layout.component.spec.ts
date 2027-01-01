import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, provideRouter, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { MCSidebarService } from '@mckit/layout-core';
import { MCFuseLayoutComponent } from './fuse-layout.component';

describe('MCFuseLayoutComponent', () => {
  let component: MCFuseLayoutComponent;
  let fixture: ComponentFixture<MCFuseLayoutComponent>;
  let sidebarService: MCSidebarService;
  let routerEvents: Subject<any>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MCFuseLayoutComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    sidebarService = TestBed.inject(MCSidebarService);
    routerEvents = TestBed.inject(Router).events as unknown as Subject<any>;
    fixture = TestBed.createComponent(MCFuseLayoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should close sidebar when closeSidebar() is called', () => {
    sidebarService.isOpen.set(true);
    component.closeSidebar();
    expect(sidebarService.isOpen()).toBeFalse();
  });

  it('should update isRouteLoading on router navigation events', () => {
    expect(component.isRouteLoading()).toBeFalse();

    routerEvents.next(new NavigationStart(1, '/dashboard'));
    expect(component.isRouteLoading()).toBeTrue();

    routerEvents.next(new NavigationEnd(1, '/dashboard', '/dashboard'));
    expect(component.isRouteLoading()).toBeFalse();

    routerEvents.next(new NavigationStart(2, '/settings'));
    expect(component.isRouteLoading()).toBeTrue();
    routerEvents.next(new NavigationCancel(2, '/settings', 'cancelled'));
    expect(component.isRouteLoading()).toBeFalse();

    routerEvents.next(new NavigationStart(3, '/error'));
    expect(component.isRouteLoading()).toBeTrue();
    routerEvents.next(new NavigationError(3, '/error', new Error('failed')));
    expect(component.isRouteLoading()).toBeFalse();
  });

  it('should show the spinner of MC Kit while a page loads', () => {
    const overlay = (): HTMLElement | null => fixture.nativeElement.querySelector('.route-loading-overlay');
    expect(overlay()).toBeNull();

    routerEvents.next(new NavigationStart(1, '/dashboard'));
    fixture.detectChanges();
    expect(Array.from(overlay()!.children, ({ tagName }) => tagName)).toEqual(['MC-SPINNER']);
    expect(overlay()!.firstElementChild!.getAttribute('aria-label')).toBe('loading');

    routerEvents.next(new NavigationEnd(1, '/dashboard', '/dashboard'));
    fixture.detectChanges();
    expect(overlay()).toBeNull();
  });

  describe('button to close the sidebar', () => {
    const element = (): HTMLElement => fixture.nativeElement;
    const button = (): HTMLButtonElement => element().querySelector('.layout-sidebar-close-button button')!;

    it('should be plain HTML with its name and its icon', () => {
      const icon = button().querySelector('.pi');

      expect(element().querySelector('p-button')).toBeNull();
      expect([button().type, button().getAttribute('aria-label')]).toEqual(['button', 'Close menu']);
      expect([icon?.className, icon?.getAttribute('aria-hidden')]).toEqual(['mc-button-icon pi pi-times', 'true']);
    });

    it('should close the sidebar when it is clicked', () => {
      sidebarService.isOpen.set(true);

      button().click();

      expect(sidebarService.isOpen()).toBeFalse();
    });

    it('should be round, without the theme and the Tailwind of the application', () => {
      const { backgroundColor, borderRadius, color, fontSize, height, paddingLeft, width } = getComputedStyle(button());

      expect([backgroundColor, color]).toEqual(['rgba(0, 0, 0, 0)', 'rgb(16, 185, 129)']);
      expect([width, height, borderRadius, fontSize, paddingLeft]).toEqual(['36px', '36px', '50%', '14px', '0px']);
    });

    it('should keep its height and its shape when the application gives others to all its buttons', () => {
      const application = document.createElement('style');
      application.textContent = '.application button { height: 90px; border-radius: 3px; }';
      document.head.prepend(application);
      element().classList.add('application');
      const { borderRadius, height } = getComputedStyle(button());
      application.remove();

      expect([height, borderRadius]).toEqual(['36px', '50%']);
    });

    it('should have its icon in the center, also from right to left', () => {
      ['ltr', 'rtl'].forEach((dir) => {
        element().dir = dir;
        const [middle, icon] = [button(), button().querySelector('.pi')!].map((target) => {
          const { left, width } = target.getBoundingClientRect();
          return left + width / 2;
        });

        expect(icon - middle).withContext(dir).toBeCloseTo(0, 1);
      });
    });

    it('should have its dark look, and a ring when the keyboard focuses it', () => {
      element().style.cssText = '--p-button-transition-duration: 0s; color-scheme: dark;';
      button().focus();
      const { color, outlineColor, outlineOffset, outlineStyle, outlineWidth } = getComputedStyle(button());

      expect([color, outlineColor]).toEqual(['rgb(52, 211, 153)', 'rgb(52, 211, 153)']);
      expect([outlineStyle, outlineWidth, outlineOffset]).toEqual(['solid', '1px', '2px']);
    });

    it('should follow the theme of the application', () => {
      element().style.cssText = `
        --p-button-transition-duration: 0s;
        --p-button-text-primary-color: rgb(1, 1, 1); --p-button-icon-only-width: 50px;`;
      const { color, height, width } = getComputedStyle(button());

      expect([color, width, height]).toEqual(['rgb(1, 1, 1)', '50px', '50px']);
    });
  });
});
