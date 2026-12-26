import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCNavigationService, MCSidebarService } from '@mckit/layout-core';
import { IconToggleSidebarButtonComponent, MCIconToggleSidebarButton } from './icon-toggle-sidebar-button.component';

describe('IconToggleSidebarButtonComponent', () => {
  let component: IconToggleSidebarButtonComponent;
  let fixture: ComponentFixture<IconToggleSidebarButtonComponent>;
  let sidebarService: MCSidebarService;
  let navigationService: MCNavigationService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IconToggleSidebarButtonComponent]
    })
    .compileComponents();

    sidebarService = TestBed.inject(MCSidebarService);
    navigationService = TestBed.inject(MCNavigationService);
    sidebarService.isOpen.set(true);
    navigationService.isMain.set(true);

    fixture = TestBed.createComponent(IconToggleSidebarButtonComponent);
    component = fixture.componentInstance;
    component.component = new MCIconToggleSidebarButton();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component.component.component).toBe(IconToggleSidebarButtonComponent);
  });

  it('should toggle sidebarService.isOpen on onClick()', () => {
    expect(sidebarService.isOpen()).toBeTrue();
    component.onClick();
    expect(sidebarService.isOpen()).toBeFalse();
    component.onClick();
    expect(sidebarService.isOpen()).toBeTrue();
  });

  it('should emit navigationService.onBack when onClickBack() is called', () => {
    let emitted = false;
    navigationService.onBack.subscribe(() => (emitted = true));

    navigationService.isMain.set(false);
    fixture.detectChanges();

    component.onClickBack();
    expect(emitted).toBeTrue();
  });

  describe('button', () => {
    const element = (): HTMLElement => fixture.nativeElement;
    const button = (): HTMLButtonElement => element().querySelector('button')!;
    const leaveMainSection = (): void => {
      navigationService.isMain.set(false);
      fixture.detectChanges();
    };

    it('should be plain HTML with its name and its icon', () => {
      const parts = (): Array<string | null | undefined> => {
        const icon = button().querySelector('.pi');
        return [button().type, button().getAttribute('aria-label'), icon?.className, icon?.getAttribute('aria-hidden')];
      };
      expect(element().querySelector('p-button')).toBeNull();
      expect(parts()).toEqual(['button', 'Toggle menu', 'mc-button-icon pi pi-bars', 'true']);

      leaveMainSection();
      expect(parts()).toEqual(['button', 'Back', 'mc-button-icon pi pi-arrow-left', 'true']);
    });

    it('should open and close the sidebar when it is clicked', () => {
      const states = [1, 2].map(() => {
        button().click();
        return sidebarService.isOpen();
      });

      expect(states).toEqual([false, true]);
    });

    it('should only go back when it is clicked outside the main section', () => {
      const backSpy = jasmine.createSpy('onBack');
      navigationService.onBack.subscribe(backSpy);

      button().click();
      expect(backSpy).not.toHaveBeenCalled();

      leaveMainSection();
      const wasOpen = sidebarService.isOpen();
      button().click();
      expect(backSpy).toHaveBeenCalledTimes(1);
      expect(sidebarService.isOpen()).toBe(wasOpen);
    });

    it('should be small and round, without the theme and the Tailwind of the application', () => {
      const look = (): string[] => {
        const { backgroundColor, borderRadius, color, fontSize, height, paddingLeft, width } = getComputedStyle(button());
        return [backgroundColor, color, width, height, borderRadius, fontSize, paddingLeft];
      };
      const expected = ['rgba(0, 0, 0, 0)', 'rgb(16, 185, 129)', '28px', '28px', '50%', '12px', '8px'];
      expect(look()).toEqual(expected);

      leaveMainSection();
      expect(look()).toEqual(expected);
    });

    it('should have a small icon, although the theme gives another size to all of them', () => {
      const theme = document.head.appendChild(document.createElement('style'));
      theme.textContent = '.pi { font-size: 30px; }';
      const { fontSize } = getComputedStyle(button().querySelector('.pi')!);
      theme.remove();

      expect(fontSize).toBe('12px');
    });

    it('should keep its size and its shape when the application gives others to all its buttons', () => {
      const application = document.createElement('style');
      application.textContent = '.application button { width: 90px; height: 90px; border-radius: 3px; }';
      document.head.prepend(application);
      element().classList.add('application');
      const { borderRadius, height, width } = getComputedStyle(button());
      application.remove();

      expect([width, height, borderRadius]).toEqual(['28px', '28px', '50%']);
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
        --p-button-transition-duration: 0s; --p-button-text-primary-color: rgb(1, 1, 1);
        --p-button-sm-icon-only-width: 50px; --p-button-sm-font-size: 20px; --p-button-sm-padding-x: 3px;`;
      const { color, fontSize, height, paddingLeft, width } = getComputedStyle(button());

      expect([color, width, height, fontSize, paddingLeft]).toEqual(['rgb(1, 1, 1)', '50px', '50px', '20px', '3px']);
    });
  });
});
