import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { StorageMap } from '@ngx-pwa/local-storage';
import { Observable, of, Subject, throwError } from 'rxjs';
import { ItemAdvancedFilterComponent } from './item-advanced-filter.component';
import { MCFilterStore } from '../../stores/filter.store';
import { MCFilter, MCTypeFilter } from '../../entities/filter';
import { MCItemFilter } from '../../entities/item-filter';
import { MCConditionResult, MCResultFilter } from '../../entities/result';

describe('ItemAdvancedFilterComponent', () => {
  let component: ItemAdvancedFilterComponent;
  let fixture: ComponentFixture<ItemAdvancedFilterComponent>;
  let store: MCFilterStore;
  let result: MCResultFilter;

  beforeEach(async () => {
    const storageSpy = jasmine.createSpyObj('StorageMap', ['get', 'set', 'delete']);
    storageSpy.get.and.returnValue(of(undefined));
    storageSpy.set.and.returnValue(of(undefined));

    const textFilter = MCFilter.text({ title: 'Name', key: 'name' });
    store = new MCFilterStore(undefined, storageSpy, [textFilter]);
    result = new MCResultFilter();
    result.filter = textFilter;

    await TestBed.configureTestingModule({
      imports: [ItemAdvancedFilterComponent],
      providers: [provideNoopAnimations()]
    }).compileComponents();

    fixture = TestBed.createComponent(ItemAdvancedFilterComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('filterStorage', store);
    fixture.componentRef.setInput('result', result);
    fixture.componentRef.setInput('isFirst', true);
    fixture.componentRef.setInput('isChildren', false);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should clear result value on onChangeFilter', () => {
    result.value = 'abc';
    component.onChangeFilter();
    expect(result.value).toBeUndefined();
  });

  it('should add child filter and emit update on clickAddFilter', () => {
    const updateSpy = spyOn(store, 'emitUpdate');
    component.clickAddFilter();
    expect(result.childrens?.length).toBe(1);
    expect(updateSpy).toHaveBeenCalled();
  });

  it('should remove filter from main or children depending on isChildren', () => {
    const removeMainSpy = spyOn(store, 'removeResultMain');
    const removeChildSpy = spyOn(store, 'removeResultInChildrenMain');

    fixture.componentRef.setInput('isChildren', false);
    component.clickRemoveFilter();
    expect(removeMainSpy).toHaveBeenCalledWith(result);

    fixture.componentRef.setInput('isChildren', true);
    component.clickRemoveFilter();
    expect(removeChildSpy).toHaveBeenCalledWith(result);
  });

  it('should refresh column for multiselect and multiselect autocomplete', () => {
    const multiFilter = MCFilter.multiselectAutocomplete({
      title: 'Users',
      key: 'users',
      filter: () => of([])
    });
    multiFilter.isShowConditions = false;
    result.filter = multiFilter;
    result.value = [1];

    component.onRefreshColumn();
    expect(result.condition).toBe(MCConditionResult.IN);
    expect(result.value).toEqual([]);
    expect(result.selectedOptions).toEqual([]);
  });

  it('should search the options of MULTISELECT_AUTOCOMPLETE', () => {
    const multiAuto = MCFilter.multiselectAutocomplete({
      title: 'Tags',
      key: 'tags',
      filter: () => of([{ label: 'Beta', value: 2 }])
    });
    result.filter = multiAuto;
    result.value = [1];
    component.availableOptions = [{ label: 'Alpha', value: 1 }];

    component.onFilterAutocomplete({ filter: 'b' });
    expect(component.filteredOptions.length).toBe(2);

    result.filter = MCFilter.multiselectAutocomplete({
      title: 'Err',
      key: 'err',
      filter: () => throwError(() => new Error('Network error'))
    });
    component.onFilterAutocomplete({ filter: 'x' });
    expect(component.isLoading).toBeFalse();
  });

  it('should group options into Selected and Available', () => {
    const options = [
      { label: 'Banana', value: 2 },
      { label: 'Apple', value: 1 },
      { label: 'Cherry', value: 3 }
    ];
    const groups = component.getGroupedOptions(options, [2]);
    expect(groups.length).toBe(2);
    expect(groups[0].label).toBe('Selected');
    expect(groups[0].items.map((i) => i.label)).toEqual(['Banana']);
    expect(groups[1].label).toBe('Available');
    expect(groups[1].items.map((i) => i.label)).toEqual(['Apple', 'Cherry']);
    expect(component.getGroupedOptions([], [])).toEqual([]);
  });

  it('should handle onMultiselectChange, onShowDropdown, and truncatePlaceholder', () => {
    const multiAuto = MCFilter.multiselectAutocomplete({
      title: 'Tags',
      key: 'tags',
      filter: () => of([])
    });
    result.filter = multiAuto;
    component.availableOptions = [{ label: 'One', value: 1 }];

    component.onMultiselectChange({ value: [1, 2] });
    expect(result.selectedOptions?.length).toBe(2);

    component.onShowDropdown();
    expect(component.filteredOptions.length).toBe(2);

    expect(component.truncatePlaceholder(undefined)).toBe('');
    expect(component.truncatePlaceholder('Short')).toBe('Short');
    expect(component.truncatePlaceholder('This is a very long placeholder string')).toBe('This is a very long ...');
  });

  describe('selects', () => {
    const fields = () => Array.from(fixture.nativeElement.querySelectorAll('button[role="combobox"]') as NodeListOf<HTMLButtonElement>);
    const state = () => fields().map((field) => [field.getAttribute('aria-label'), field.textContent?.trim(), field.disabled]);

    it('should have a name, and show the column and the condition', async () => {
      fixture.autoDetectChanges();
      await fixture.whenStable();
      const condition = component.conditions.find(({ value }) => value === result.condition)!.label;
      expect(state().slice(1)).toEqual([['Column', 'Name', false], ['Condition', condition, false]]);
      expect(state()[0][2]).withContext('operator').toBeTrue();
    });

    it('should clear the value when another column is chosen, and show its options', async () => {
      const status = MCFilter.select({ title: 'Status', key: 'status', options: [{ label: 'Active', value: 1 }] });
      component.filters.set([result.filter!, status]);
      result.value = 'abc';
      fixture.autoDetectChanges();
      await fixture.whenStable();
      const choose = async (name: string, text: string) => {
        fields().find((field) => field.getAttribute('aria-label') === name)!.click();
        Array.from(document.querySelectorAll<HTMLElement>('.mc-select-option')).find((option) => option.textContent === text)!.click();
        await fixture.whenStable();
      };

      await choose('Column', 'Status');
      expect([result.filter, result.value]).toEqual([status, undefined]);
      await choose('Value', 'Active');
      expect(result.value).toBe(1);
    });
  });

  describe('suggestions', () => {
    const field = (): HTMLInputElement => fixture.nativeElement.querySelector('input[aria-label="Value"]');
    const options = () => Array.from(document.querySelectorAll<HTMLElement>('body > .mc-select-panel [role="option"]'));
    const write = async (text: string) => {
      field().value = text;
      field().dispatchEvent(new Event('input'));
      await new Promise((resolve) => setTimeout(resolve, 350));
      await fixture.whenStable();
    };
    const show = async (filter: (query: string) => Observable<MCItemFilter[]>) => {
      result.filter = MCFilter.autocomplete({ title: 'Tag', key: 'tag', placeholder: 'A placeholder that is too long', filter });
      fixture.autoDetectChanges();
      await fixture.whenStable();
      field().focus();
    };

    it('should show them in order, and give the value of the chosen one', async () => {
      const queries: string[] = [];
      await show((query) => { queries.push(query); return of([{ label: 'Zebra', value: 'z' }, { label: 'Alpha', value: 'a' }]); });
      expect(field().placeholder).toBe('A placeholder that i...');
      await write('al');
      expect([queries, result.value, options().map((option) => option.textContent)]).toEqual([['al'], 'al', ['Alpha', 'Zebra']]);
      options()[0].click();
      await fixture.whenStable();
      expect([result.value, field().value]).toEqual(['a', 'Alpha']);

      fixture.nativeElement.querySelector('.mc-autocomplete-clear').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await fixture.whenStable();
      expect([result.value, field().value]).toEqual([null, '']);
    });

    it('should keep the text when the search fails', async () => {
      const log = spyOn(console, 'error');
      await show(() => throwError(() => new Error('Network error')));
      await write('al');
      expect([log.calls.count(), result.value, options().length, field().getAttribute('aria-busy')]).toEqual([1, 'al', 0, null]);
    });
  });

  describe('multiple values', () => {
    const field = (): HTMLElement => fixture.nativeElement.querySelector('button[aria-label="Value"]');
    const panel = () => document.querySelector<HTMLElement>('body > .mc-select-panel');
    const groups = () => Array.from(panel()!.querySelectorAll<HTMLElement>('[role="group"]')).map((group) =>
      [group.getAttribute('aria-label'), ...Array.from(group.querySelectorAll('[role="option"]')).map((option) => option.textContent?.trim())]);
    const choose = async (text: string) => {
      Array.from(panel()!.querySelectorAll<HTMLElement>('[role="option"]')).find((option) => option.textContent?.trim() === text)!.click();
      await fixture.whenStable();
    };
    const open = async (filter: MCFilter) => {
      result.filter = filter;
      result.value = [];
      fixture.autoDetectChanges();
      await fixture.whenStable();
      field().click();
      await fixture.whenStable();
    };

    it('should have the selected ones first, and show how many they are', async () => {
      await open(MCFilter.multiselect({ title: 'Tags', key: 'tags', options: [{ label: 'B', value: 2 }, { label: 'A', value: 1 }, { label: 'C', value: 3 }] }));
      expect(groups()).toEqual([['Available', 'A', 'B', 'C']]);
      await choose('B');
      expect(groups()).toEqual([['Selected', 'B'], ['Available', 'A', 'C']]);
      expect([result.value, field().textContent?.trim()]).toEqual([[2], 'B']);
      await choose('A');
      expect([result.value, field().textContent?.trim()]).toEqual([[2, 1], '2 items selected']);
    });

    it('should ask for the options that the user looks for, and keep the ones that were chosen', async () => {
      const response = new Subject<{ label: string; value: number }[]>();
      const queries: string[] = [];
      await open(MCFilter.multiselectAutocomplete({ title: 'Tags', key: 'tags', filter: (query: string) => { queries.push(query); return response; } }));
      const search = panel()!.querySelector('input[type="text"]') as HTMLInputElement;
      search.value = 'on';
      search.dispatchEvent(new Event('input'));
      await fixture.whenStable();
      expect([queries, panel()!.querySelector('.mc-select-empty')?.textContent?.trim()]).toEqual([['on'], 'Loading results...']);

      response.next([{ label: 'Two', value: 2 }, { label: 'One', value: 1 }]);
      fixture.componentRef.changeDetectorRef.markForCheck();
      await fixture.whenStable();
      expect(groups()).withContext('only the ones with that text').toEqual([['Available', 'One']]);
      await choose('One');
      expect(result.selectedOptions).toEqual([{ label: 'One', value: 1 }]);

      field().click();
      await fixture.whenStable();
      field().click();
      await fixture.whenStable();
      expect(groups()).toEqual([['Selected', 'One'], ['Available', 'Two']]);
    });
  });

  describe('buttons', () => {
    const element = (): HTMLElement => fixture.nativeElement;
    const removeIcon = (): HTMLButtonElement | null => element().querySelector('button[aria-label="Remove filter"]');
    const buttonWith = (text: string): HTMLButtonElement | undefined =>
      Array.from(element().querySelectorAll('button')).find((button) => button.textContent?.trim() === text);

    it('should be plain HTML with their icon', () => {
      const buttons = [removeIcon(), buttonWith('Remove filter')];

      expect(element().querySelector('p-button')).toBeNull();
      expect(buttons.map((button) => button?.type)).toEqual(['button', 'button']);
      expect(buttons.map((button) => button?.querySelector('.pi.pi-times')?.getAttribute('aria-hidden'))).toEqual(['true', 'true']);
    });

    it('should remove the filter with any of the two', () => {
      const removeSpy = spyOn(store, 'removeResultMain');

      removeIcon()?.click();
      buttonWith('Remove filter')?.click();

      expect(removeSpy.calls.allArgs()).toEqual([[result], [result]]);
    });

    it('should add a filter to the group', () => {
      result.childrens = [];
      fixture.componentRef.setInput('isFirst', false);
      fixture.detectChanges();

      const add = buttonWith('+ New Filter');
      add?.click();

      expect([add?.type, result.childrens.length]).toEqual(['button', 1]);
    });

    it('should show only one of the two in each size of the screen, with the Tailwind of the application', () => {
      const style = document.head.appendChild(document.createElement('style'));
      const small = '.hidden { display: none; }';
      const large = `${small} .lg\\:block { display: block; } .lg\\:hidden { display: none; }`;
      const visible = [small, large].map((utilities) => {
        style.textContent = `@layer utilities { ${utilities} }`;
        return [removeIcon(), buttonWith('Remove filter')].map((button) => button!.offsetWidth > 0);
      });
      style.remove();

      expect(visible).toEqual([[false, true], [true, false]]);
    });

    it('should have their look without the theme and the Tailwind of the application', () => {
      const icon = getComputedStyle(removeIcon()!);
      expect([icon.backgroundColor, icon.color, icon.width, icon.height, icon.paddingLeft]).toEqual(['rgba(0, 0, 0, 0)', 'rgb(16, 185, 129)', '36px', '35px', '0px']);

      const labelled = getComputedStyle(buttonWith('Remove filter')!);
      expect([labelled.borderTopColor, labelled.color, labelled.height]).toEqual(['rgb(167, 243, 208)', 'rgb(16, 185, 129)', '35px']);

      result.childrens = [];
      fixture.componentRef.setInput('isFirst', false);
      fixture.detectChanges();
      expect(getComputedStyle(buttonWith('+ New Filter')!).color).toBe('rgb(14, 165, 233)');
    });

    it('should follow the theme of the application', () => {
      element().style.cssText = `
        --p-button-transition-duration: 0s;
        --p-button-text-primary-color: rgb(1, 1, 1); --p-button-icon-only-width: 50px;`;
      const { color, width } = getComputedStyle(removeIcon()!);

      expect([color, width]).toEqual(['rgb(1, 1, 1)', '50px']);
    });

    it('should have the icon in the middle, or at the left of the text', () => {
      const distanceToTheMiddle = (button: HTMLButtonElement): number => {
        const [middle, icon] = [button, button.querySelector('.pi')!].map((target) => {
          const { left, width } = target.getBoundingClientRect();
          return left + width / 2;
        });
        return icon - middle;
      };

      ['ltr', 'rtl'].forEach((dir) => {
        element().dir = dir;
        expect(distanceToTheMiddle(removeIcon()!)).withContext(dir).toBeCloseTo(0, 1);
        expect(distanceToTheMiddle(buttonWith('Remove filter')!)).withContext(dir).toBeLessThan(-30);
      });
    });
  });
});
