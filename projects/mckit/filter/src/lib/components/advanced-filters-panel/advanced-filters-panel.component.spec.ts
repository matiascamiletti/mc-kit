import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { StorageMap } from '@ngx-pwa/local-storage';
import { of } from 'rxjs';
import { AdvancedFiltersPanelComponent } from './advanced-filters-panel.component';
import { MCFilterStore } from '../../stores/filter.store';
import { MCFilter } from '../../entities/filter';
import { MCFilterNavigationService } from '../../services/filter-navigation.service';
import { MCFilterTypePanel } from '../../entities/type-panel';

describe('AdvancedFiltersPanelComponent', () => {
  let component: AdvancedFiltersPanelComponent;
  let fixture: ComponentFixture<AdvancedFiltersPanelComponent>;
  let store: MCFilterStore;
  let navService: MCFilterNavigationService;

  beforeEach(async () => {
    const storageSpy = jasmine.createSpyObj('StorageMap', ['get', 'set', 'delete']);
    storageSpy.get.and.returnValue(of(undefined));
    storageSpy.set.and.returnValue(of(undefined));

    store = new MCFilterStore(undefined, storageSpy, [
      MCFilter.text({ title: 'Name', key: 'name' }),
      MCFilter.textQuickFilter({ title: 'Quick', key: 'quick', options: [] })
    ]);

    await TestBed.configureTestingModule({
      imports: [AdvancedFiltersPanelComponent],
      providers: [provideNoopAnimations()]
    }).compileComponents();

    navService = TestBed.inject(MCFilterNavigationService);
    fixture = TestBed.createComponent(AdvancedFiltersPanelComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('filterStorage', store);
    fixture.detectChanges();
  });

  it('should create and load storage filters', () => {
    expect(component).toBeTruthy();
    expect(component.filters().length).toBe(2);
    expect(component.hasQuickFilters()).toBeTrue();
  });

  it('should add filter, add group, and remove filter', () => {
    component.clickAddFilter();
    expect(component.results().length).toBe(1);

    component.clickAddGroup();
    expect(component.results().length).toBe(2);
    expect(component.results()[1].childrens?.length).toBe(1);

    component.clickRemoveFilter(0);
    expect(component.results().length).toBe(1);
  });

  it('should apply filters, clear all, and switch to quick filters', () => {
    const applySpy = spyOn(store, 'emitApply').and.callThrough();
    const cleanSpy = spyOn(store, 'cleanResults').and.callThrough();

    component.clickApply();
    expect(applySpy).toHaveBeenCalled();

    component.clickClearAll();
    expect(cleanSpy).toHaveBeenCalled();

    navService.setAdvancedPanel();
    component.clickSwitchToQuick();
    expect(navService.getTypePanel()).toBe(MCFilterTypePanel.BASIC);
  });

  it('should have a line only when there are quick filters, as plain HTML', () => {
    const divider: HTMLElement = fixture.nativeElement.querySelector('.mc-divider');
    const { borderTopColor, borderTopStyle, borderTopWidth } = getComputedStyle(divider, '::before');

    expect(fixture.nativeElement.querySelector('p-divider')).toBeNull();
    expect(divider.getAttribute('role')).toBe('separator');
    expect([borderTopColor, borderTopStyle, borderTopWidth]).toEqual(['rgb(226, 232, 240)', 'solid', '1px']);
    expect([getComputedStyle(divider).margin, divider.offsetHeight]).toEqual(['14px 0px', 0]);

    component.hasQuickFilters.set(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.mc-divider')).toBeNull();
  });

  describe('buttons', () => {
    const texts = ['Clear all', 'Apply', '+ New Filter', '+ New group', 'Switch to quick filters'];
    const element = (): HTMLElement => fixture.nativeElement;
    const buttonWith = (text: string): HTMLButtonElement | undefined =>
      Array.from(element().querySelectorAll('button')).find((button) => button.textContent?.trim() === text);
    const click = (text: string): void => {
      buttonWith(text)?.click();
      fixture.detectChanges();
    };

    it('should be plain HTML', () => {
      expect(element().querySelector('p-button')).toBeNull();
      expect(texts.map((text) => buttonWith(text)?.type)).toEqual(texts.map(() => 'button'));
    });

    it('should add filters and groups, apply them and clear them', () => {
      const applySpy = spyOn(store, 'emitApply').and.callThrough();
      expect(buttonWith('Apply')?.disabled).toBeTrue();

      click('+ New Filter');
      click('+ New group');
      expect(component.results().map((result) => result.childrens?.length)).toEqual([undefined, 1]);
      expect(buttonWith('Apply')?.disabled).toBeFalse();

      click('Apply');
      expect(applySpy).toHaveBeenCalledTimes(1);

      click('Clear all');
      expect(component.results()).toEqual([]);
      expect(buttonWith('Apply')?.disabled).toBeTrue();
    });

    it('should go to the quick filters only when there are some', () => {
      navService.setAdvancedPanel();
      click('Switch to quick filters');
      expect(navService.getTypePanel()).toBe(MCFilterTypePanel.BASIC);

      component.hasQuickFilters.set(false);
      fixture.detectChanges();
      expect(buttonWith('Switch to quick filters')).toBeUndefined();
    });

    it('should keep the colors of the ones with only text when the application gives others to all its buttons', () => {
      const application = document.createElement('style');
      application.textContent = '.application button { transition: none; border-color: red; background: yellow; color: red; }';
      document.head.prepend(application);
      element().classList.add('application');
      const looks = ['Clear all', '+ New Filter'].map((text) => {
        const { backgroundColor, borderTopColor, color } = getComputedStyle(buttonWith(text)!);
        return [borderTopColor, backgroundColor, color];
      });
      application.remove();

      const transparent = 'rgba(0, 0, 0, 0)';
      expect(looks).toEqual([[transparent, transparent, 'rgb(100, 116, 139)'], [transparent, transparent, 'rgb(14, 165, 233)']]);
    });

    it('should have their look without the theme and the Tailwind of the application', () => {
      const looks = texts.map((text) => {
        const { backgroundColor, color, height, opacity } = getComputedStyle(buttonWith(text)!);
        return [backgroundColor, color, height, opacity];
      });

      expect(looks).toEqual([
        ['rgba(0, 0, 0, 0)', 'rgb(100, 116, 139)', '35px', '1'],
        ['rgb(34, 197, 94)', 'rgb(255, 255, 255)', '35px', '0.6'],
        ['rgba(0, 0, 0, 0)', 'rgb(14, 165, 233)', '35px', '1'],
        ['rgba(0, 0, 0, 0)', 'rgb(14, 165, 233)', '35px', '1'],
        ['rgba(0, 0, 0, 0)', 'rgb(14, 165, 233)', '35px', '1'],
      ]);
    });

    it('should have their dark look', () => {
      element().style.cssText = '--p-button-transition-duration: 0s; color-scheme: dark;';
      const colors = ['Clear all', '+ New Filter', 'Apply'].map((text) => getComputedStyle(buttonWith(text)!).color);

      expect(colors).toEqual(['rgb(161, 161, 170)', 'rgb(56, 189, 248)', 'rgb(5, 46, 22)']);
      expect(getComputedStyle(buttonWith('Apply')!).backgroundColor).toBe('rgb(74, 222, 128)');
    });

    it('should follow the theme of the application', () => {
      element().style.cssText = `
        --p-button-transition-duration: 0s;
        --p-button-text-secondary-color: rgb(1, 1, 1); --p-button-text-info-color: rgb(2, 2, 2);
        --p-button-success-color: rgb(3, 3, 3); --p-button-success-background: rgb(4, 4, 4);`;
      const colors = ['Clear all', '+ New Filter', 'Apply'].map((text) => getComputedStyle(buttonWith(text)!).color);

      expect(colors).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)', 'rgb(3, 3, 3)']);
      expect(getComputedStyle(buttonWith('Apply')!).backgroundColor).toBe('rgb(4, 4, 4)');
    });
  });
});
