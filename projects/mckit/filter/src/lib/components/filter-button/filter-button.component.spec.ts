import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { StorageMap } from '@ngx-pwa/local-storage';
import { of } from 'rxjs';
import { MCFilterButton } from './filter-button.component';
import { MCFilterPanelComponent } from '../filter-panel/filter-panel.component';
import { MCFilter } from '../../entities/filter';
import { MCResultFilter } from '../../entities/result';

describe('MCFilterButton', () => {
  let component: MCFilterButton;
  let fixture: ComponentFixture<MCFilterButton>;

  beforeEach(async () => {
    const storageSpy = jasmine.createSpyObj('StorageMap', ['get', 'set', 'delete']);
    storageSpy.get.and.returnValue(of(undefined));
    storageSpy.set.and.returnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [MCFilterButton],
      providers: [
        provideNoopAnimations(),
        { provide: StorageMap, useValue: storageSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MCFilterButton);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('config', {
      filters: [MCFilter.text({ title: 'Name', key: 'name' })]
    });
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should update total and compute severity', () => {
    component.updateTotal(0);
    expect(component.total()).toBe('');
    expect(component.severity()).toBe('secondary');

    component.updateTotal(3);
    expect(component.total()).toBe('3');
    expect(component.severity()).toBe('primary');
  });

  it('should emit change when onChange is called', () => {
    const changeSpy = spyOn(component.change, 'emit');
    const results = [new MCResultFilter()];
    component.onChange(results);
    expect(changeSpy).toHaveBeenCalledWith(results);
  });

  describe('button', () => {
    const button = (): HTMLButtonElement => fixture.nativeElement.querySelector('button');
    const badge = (): HTMLElement | null => button().querySelector('.mc-button-badge');
    const setTotal = (total: number): void => {
      component.updateTotal(total);
      fixture.detectChanges();
    };

    it('should be plain HTML with its icon', () => {
      expect(fixture.nativeElement.querySelector('p-button')).toBeNull();
      expect([button().type, button().textContent?.trim()]).toEqual(['button', 'Filters']);
      expect(button().querySelector('.pi.pi-filter')?.getAttribute('aria-hidden')).toBe('true');
    });

    it('should have the icon at the left, also from right to left', () => {
      const iconIsFirst = (dir: string): boolean => {
        fixture.nativeElement.dir = dir;
        const { left, width } = button().getBoundingClientRect();
        return button().querySelector('.pi')!.getBoundingClientRect().left < left + width / 2;
      };

      expect(['ltr', 'rtl'].map(iconIsFirst)).toEqual([true, true]);
    });

    it('should open and close the panel, next to the button', () => {
      const panel: MCFilterPanelComponent = fixture.debugElement.query(By.directive(MCFilterPanelComponent)).componentInstance;
      const targets: Array<EventTarget | null> = [];
      spyOn(panel, 'toggle').and.callFake((event: MouseEvent) => targets.push(event.currentTarget));

      button().click();

      expect(targets).toEqual([button()]);
    });

    it('should show how many filters are active', () => {
      expect(badge()).toBeNull();

      setTotal(3);
      expect(badge()?.textContent).toBe('3');

      setTotal(0);
      expect(badge()).toBeNull();
    });

    it('should have its look without the theme and the Tailwind of the application', () => {
      const look = (): string[] => {
        const { backgroundColor, borderTopColor, color, height } = getComputedStyle(button());
        return [backgroundColor, borderTopColor, color, height];
      };
      expect(look()).toEqual(['rgba(0, 0, 0, 0)', 'rgb(226, 232, 240)', 'rgb(100, 116, 139)', '35px']);

      setTotal(3);
      button().style.transition = 'none';
      expect(look()).toEqual(['rgba(0, 0, 0, 0)', 'rgb(167, 243, 208)', 'rgb(16, 185, 129)', '35px']);
    });

    it('should have its dark look, and a ring when the keyboard focuses it', () => {
      fixture.nativeElement.style.cssText = '--p-button-transition-duration: 0s; color-scheme: dark;';
      setTotal(3);
      button().focus();
      const { borderTopColor, color, outlineColor, outlineOffset, outlineStyle, outlineWidth } = getComputedStyle(button());
      const count = getComputedStyle(badge()!);

      expect([color, borderTopColor]).toEqual(['rgb(52, 211, 153)', 'rgb(4, 120, 87)']);
      expect([count.color, count.backgroundColor]).toEqual(['rgb(212, 212, 216)', 'rgb(39, 39, 42)']);
      expect([outlineColor, outlineStyle, outlineWidth, outlineOffset]).toEqual(['rgb(52, 211, 153)', 'solid', '1px', '2px']);
    });

    it('should follow the theme of the application', () => {
      fixture.nativeElement.style.cssText = `
        --p-button-transition-duration: 0s;
        --p-button-outlined-secondary-color: rgb(1, 1, 1); --p-button-outlined-secondary-border-color: rgb(2, 2, 2);
        --p-button-outlined-primary-color: rgb(3, 3, 3); --p-button-outlined-primary-border-color: rgb(4, 4, 4);
        --p-badge-secondary-color: rgb(5, 5, 5); --p-badge-secondary-background: rgb(6, 6, 6);`;
      const colors = (target: Element): string[] => {
        const { backgroundColor, borderTopColor, color } = getComputedStyle(target);
        return target === button() ? [color, borderTopColor] : [color, backgroundColor];
      };
      expect(colors(button())).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)']);

      setTotal(3);
      expect(colors(button())).toEqual(['rgb(3, 3, 3)', 'rgb(4, 4, 4)']);
      expect(colors(badge()!)).toEqual(['rgb(5, 5, 5)', 'rgb(6, 6, 6)']);
    });

    it('should take the colors that the application gives to all its buttons only when it is the primary one', () => {
      const application = document.createElement('style');
      application.textContent = '.application button { transition: none; border-color: red; background: yellow; color: red; }';
      document.head.prepend(application);
      fixture.nativeElement.classList.add('application');
      const looks = [0, 3].map((total) => {
        setTotal(total);
        const { backgroundColor, borderTopColor, color } = getComputedStyle(button());
        return [borderTopColor, backgroundColor, color];
      });
      application.remove();

      expect(looks).toEqual([
        ['rgb(226, 232, 240)', 'rgb(255, 255, 0)', 'rgb(100, 116, 139)'],
        ['rgb(255, 0, 0)', 'rgb(255, 255, 0)', 'rgb(255, 0, 0)']
      ]);
    });

    it('should have a round badge with one digit and a longer one with more', () => {
      const look = (): string[] => {
        const { backgroundColor, color, height, borderRadius, paddingLeft } = getComputedStyle(badge()!);
        return [backgroundColor, color, height, borderRadius, paddingLeft];
      };

      setTotal(3);
      expect(look()).toEqual(['rgb(241, 245, 249)', 'rgb(71, 85, 105)', '16px', '50%', '0px']);
      expect(badge()!.offsetWidth).toBe(16);

      setTotal(12);
      expect(look()).toEqual(['rgb(241, 245, 249)', 'rgb(71, 85, 105)', '16px', '6px', '6px']);
    });
  });
});
