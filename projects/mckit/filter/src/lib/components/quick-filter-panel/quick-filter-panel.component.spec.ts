import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { StorageMap } from '@ngx-pwa/local-storage';
import { of } from 'rxjs';
import { QuickFilterPanelComponent } from './quick-filter-panel.component';
import { MCFilterStore } from '../../stores/filter.store';
import { MCFilter } from '../../entities/filter';
import { MCFilterNavigationService } from '../../services/filter-navigation.service';
import { MCFilterTypePanel } from '../../entities/type-panel';

describe('QuickFilterPanelComponent', () => {
  let component: QuickFilterPanelComponent;
  let fixture: ComponentFixture<QuickFilterPanelComponent>;
  let store: MCFilterStore;
  let navService: MCFilterNavigationService;
  let quickFilter: MCFilter;

  beforeEach(async () => {
    const storageSpy = jasmine.createSpyObj('StorageMap', ['get', 'set', 'delete']);
    storageSpy.get.and.returnValue(of(undefined));
    storageSpy.set.and.returnValue(of(undefined));

    quickFilter = MCFilter.selectQuickFilter({
      title: 'Status',
      key: 'status',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Closed', value: 'closed' }
      ]
    });
    store = new MCFilterStore(undefined, storageSpy, [quickFilter]);

    await TestBed.configureTestingModule({
      imports: [QuickFilterPanelComponent],
      providers: [provideNoopAnimations()]
    }).compileComponents();

    navService = TestBed.inject(MCFilterNavigationService);
    fixture = TestBed.createComponent(QuickFilterPanelComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('filterStorage', store);
    fixture.detectChanges();
  });

  it('should create and load quick filters', () => {
    expect(component).toBeTruthy();
    expect(component.quickFilters().length).toBe(1);
  });

  it('should select item, replace existing selection, and check isItemSelected', () => {
    const item1 = { label: 'Active', value: 'active' };
    const item2 = { label: 'Closed', value: 'closed' };

    expect(component.isItemSelected(quickFilter, item1)).toBeFalse();

    component.clickItem(quickFilter, item1);
    expect(component.isItemSelected(quickFilter, item1)).toBeTrue();

    component.clickItem(quickFilter, item2);
    expect(component.isItemSelected(quickFilter, item1)).toBeFalse();
    expect(component.isItemSelected(quickFilter, item2)).toBeTrue();
  });

  it('should clear all and switch to advanced filters', () => {
    component.clickItem(quickFilter, { label: 'Active', value: 'active' });
    expect(component.results().length).toBe(1);

    component.clickClearAll();
    expect(component.results().length).toBe(0);

    component.clickSwitchToAdvanced();
    expect(navService.getTypePanel()).toBe(MCFilterTypePanel.ADVANCED);
  });

  it('should have a line above the button of the advanced filters, as plain HTML', () => {
    const divider: HTMLElement = fixture.nativeElement.querySelector('.mc-divider');
    const { borderTopColor, borderTopStyle, borderTopWidth } = getComputedStyle(divider, '::before');

    expect(fixture.nativeElement.querySelector('p-divider')).toBeNull();
    expect(divider.getAttribute('role')).toBe('separator');
    expect([borderTopColor, borderTopStyle, borderTopWidth]).toEqual(['rgb(226, 232, 240)', 'solid', '1px']);
    expect([getComputedStyle(divider).margin, divider.offsetHeight]).toEqual(['14px 0px', 0]);
  });

  describe('options', () => {
    const list = (): HTMLElement => fixture.nativeElement.querySelector('.mc-quick-filter-options');
    const options = (): HTMLElement[] => Array.from(list().querySelectorAll<HTMLElement>('.subitem-quickfilter'));
    const active = (): (string | undefined)[] =>
      options().filter((option) => option.classList.contains('active')).map((option) => option.textContent?.trim());

    it('should be in a plain HTML list, with its size and its name', () => {
      const { width, height } = getComputedStyle(list());

      expect(fixture.nativeElement.querySelector('p-scroller')).toBeNull();
      expect(options().map((option) => option.textContent?.trim())).toEqual(['Active', 'Closed']);
      expect([width, height]).toEqual(['160px', '180px']);
      expect(list().getAttribute('aria-label')).toBe('Status');
    });

    it('should scroll, also with the keyboard, when they do not fit', () => {
      expect(list().scrollHeight).toBe(list().clientHeight);

      quickFilter.options = Array.from({ length: 50 }, (_, index) => ({ label: `Option ${index}`, value: index }));
      fixture.detectChanges();
      list().scrollTop = list().scrollHeight;

      expect(options().length).toBe(50);
      expect(list().scrollTop).toBeGreaterThan(0);
      expect(options()[49].getBoundingClientRect().bottom).toBeLessThanOrEqual(list().getBoundingClientRect().bottom + 1);
      expect(list().tabIndex).toBe(0);
    });

    it('should select the one that is clicked, in place of the previous one', () => {
      expect(active()).toEqual([]);

      options()[0].click();
      fixture.detectChanges();
      expect(active()).toEqual(['Active']);

      options()[1].click();
      fixture.detectChanges();
      expect(active()).toEqual(['Closed']);
      expect(component.results().map((result) => result.value)).toEqual(['closed']);
    });
  });

  describe('buttons', () => {
    const element = (): HTMLElement => fixture.nativeElement;
    const buttonWith = (text: string): HTMLButtonElement | undefined =>
      Array.from(element().querySelectorAll('button')).find((button) => button.textContent?.trim() === text);
    const select = (): void => {
      component.clickItem(quickFilter, { label: 'Active', value: 'active' });
      fixture.detectChanges();
    };

    it('should be plain HTML', () => {
      select();

      expect(element().querySelector('p-button')).toBeNull();
      expect(['Clear all', 'Switch to advanced filters'].map((text) => buttonWith(text)?.type)).toEqual(['button', 'button']);
    });

    it('should clear the filters only when there are some', () => {
      expect(buttonWith('Clear all')).toBeUndefined();

      select();
      buttonWith('Clear all')?.click();
      fixture.detectChanges();

      expect(component.results()).toEqual([]);
      expect(buttonWith('Clear all')).toBeUndefined();
    });

    it('should go to the advanced filters', () => {
      navService.setBasicPanel();
      buttonWith('Switch to advanced filters')?.click();

      expect(navService.getTypePanel()).toBe(MCFilterTypePanel.ADVANCED);
    });

    it('should have their look without the theme and the Tailwind of the application', () => {
      select();
      const looks = ['Clear all', 'Switch to advanced filters'].map((text) => {
        const { backgroundColor, color, height } = getComputedStyle(buttonWith(text)!);
        return [backgroundColor, color, height];
      });

      expect(looks).toEqual([
        ['rgba(0, 0, 0, 0)', 'rgb(100, 116, 139)', '35px'],
        ['rgba(0, 0, 0, 0)', 'rgb(14, 165, 233)', '35px'],
      ]);
    });
  });
});
