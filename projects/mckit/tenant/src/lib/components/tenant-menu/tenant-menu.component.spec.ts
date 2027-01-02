import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { BehaviorSubject, of } from 'rxjs';
import { MCTenantMenu, TenantMenuComponent } from './tenant-menu.component';
import { MCTenantService } from '../../services/tenant.service';
import { MCTenant } from '../../entities/mc_tenant';

describe('TenantMenuComponent', () => {
  let component: TenantMenuComponent;
  let fixture: ComponentFixture<TenantMenuComponent>;
  let mockTenantService: jasmine.SpyObj<MCTenantService>;
  let currentTenant$: BehaviorSubject<MCTenant | undefined>;
  const tenantA: MCTenant = { id: 1, name: 'Tenant A' };
  const tenantB: MCTenant = { id: 2, name: 'Tenant B' };

  beforeEach(async () => {
    currentTenant$ = new BehaviorSubject<MCTenant | undefined>(tenantA);
    mockTenantService = jasmine.createSpyObj<MCTenantService>('MCTenantService', [
      'list',
      'getCurrent',
      'clickTenant',
      'clickNew',
      'clickCurrent'
    ]);
    mockTenantService.getCurrent.and.returnValue(currentTenant$.asObservable());
    mockTenantService.list.and.returnValue(of({ data: [tenantA, tenantB] }));

    await TestBed.configureTestingModule({
      imports: [TenantMenuComponent],
      providers: [
        provideNoopAnimations(),
        { provide: MCTenantService, useValue: mockTenantService }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TenantMenuComponent);
    component = fixture.componentInstance;
    component.component = new MCTenantMenu(true);
    fixture.detectChanges();
  });

  it('should create and load current tenant and tenant list', () => {
    expect(component).toBeTruthy();
    expect(component.current()).toEqual(tenantA);
    expect(component.isLoading()).toBeFalse();
    expect(component.items().length).toBe(3);
    expect(component.items()[2].label).toBe('New tenant');
  });

  it('should show the image of the current tenant, only if it has one', () => {
    const image = (): HTMLImageElement | null => fixture.nativeElement.querySelector('img');
    expect(image()).toBeNull();
    for (const image_url of ['https://example.com/a.png', 'https://example.com/b.png']) {
      currentTenant$.next({ ...tenantA, image_url });
      fixture.detectChanges();
      expect(image()?.src).toBe(image_url);
    }
  });

  it('should trigger clickTenant and clickNew commands from menu items', () => {
    const items = component.items();
    items[0].command!({} as any);
    expect(mockTenantService.clickTenant).toHaveBeenCalledWith(tenantA);

    items[2].command!({} as any);
    expect(mockTenantService.clickNew).toHaveBeenCalled();
  });

  it('should not include New tenant option when allowNewTenant is false', () => {
    component.component = new MCTenantMenu(false);
    component.loadAllTenants();
    expect(component.items().length).toBe(2);
  });

  it('should call tenantService.clickCurrent on onClickCurrent()', () => {
    component.onClickCurrent();
    expect(mockTenantService.clickCurrent).toHaveBeenCalledWith(tenantA);
  });

  describe('buttons', () => {
    let current: HTMLButtonElement;
    let arrow: HTMLButtonElement;

    const menu = () => document.querySelector<HTMLElement>('body > [role="menu"]');
    const press = (element: Element, key: string) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      element.dispatchEvent(event);
      fixture.detectChanges();
      return event;
    };
    const expanded = () => [arrow.getAttribute('aria-expanded'), arrow.getAttribute('aria-controls')];

    beforeEach(() => {
      [current, arrow] = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button'));
    });

    afterEach(() => fixture.destroy());

    it('should have a name and say if the menu is open', () => {
      expect([current.type, arrow.type, current.textContent!.trim()]).toEqual(['button', 'button', 'Tenant A']);
      expect([arrow.getAttribute('aria-label'), arrow.getAttribute('aria-haspopup')]).toEqual(['Change tenant', 'menu']);
      expect(expanded()).toEqual(['false', null]);
      arrow.click();
      fixture.detectChanges();
      expect(expanded()).toEqual(['true', menu()!.id]);
      press(menu()!, 'Escape');
      expect(expanded()).toEqual(['false', null]);
    });

    it('should choose the current tenant with the first one, without opening the menu', () => {
      current.click();
      fixture.detectChanges();
      expect(mockTenantService.clickCurrent).toHaveBeenCalledOnceWith(tenantA);
      expect(menu()).toBeNull();
    });

    it('should choose another tenant in the menu, which is as wide as both buttons', () => {
      arrow.click();
      fixture.detectChanges();
      const items = Array.from(menu()!.querySelectorAll<HTMLElement>('[role="menuitem"]'));
      expect(items.map(item => item.textContent!.trim())).toEqual(['Tenant A', 'Tenant B', 'New tenant']);
      expect(menu()!.offsetWidth).toBeGreaterThanOrEqual(arrow.parentElement!.offsetWidth);
      items[1].click();
      fixture.detectChanges();
      expect(mockTenantService.clickTenant).toHaveBeenCalledOnceWith(tenantB);
      expect(menu()).toBeNull();
    });

    it('should open the menu with the arrows of the keyboard, without moving the page', () => {
      for (const key of ['ArrowDown', 'ArrowUp']) {
        expect(press(arrow, key).defaultPrevented).toBeTrue();
        expect(document.activeElement).toBe(menu());
        press(menu()!, 'Escape');
        expect(document.activeElement).toBe(arrow);
      }
    });

    it('should look like one button', () => {
      const radius = (button: Element) => getComputedStyle(button).borderRadius;
      expect([radius(current), radius(arrow)]).toEqual(['6px 0px 0px 6px', '0px 6px 6px 0px']);
      expect(current.getBoundingClientRect().right).toBeCloseTo(arrow.getBoundingClientRect().left, 1);
    });
  });

  it('should unsubscribe on destroy', () => {
    const unsubSpy = spyOn(component.currentSubscription!, 'unsubscribe');
    component.ngOnDestroy();
    expect(unsubSpy).toHaveBeenCalled();
  });
});
