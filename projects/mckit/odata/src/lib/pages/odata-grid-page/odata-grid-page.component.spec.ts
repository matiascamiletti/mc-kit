import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { MCApiRestHttpService, MCColumn } from '@mckit/core';
import { StorageMap } from '@ngx-pwa/local-storage';
import { of } from 'rxjs';
import { MCItemGridTemplateDirective } from '../../directives/item-grid-template.directive';
import { MCOdataGridLayoutType, MCOdataGridPage } from './odata-grid-page.component';

interface User {
  id: number;
  name: string;
}

@Component({
  imports: [MCItemGridTemplateDirective, MCOdataGridPage],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <mc-odata-grid-page [columns]="columns" [httpService]="httpService" [gridDisabled]="isGridDisabled()" [searchFieldsKey]="searchFieldsKey()">
      <ng-template mcItemGridTemplate let-user><p class="user">{{ user.name }}</p></ng-template>
    </mc-odata-grid-page>`
})
class UsersPage {
  readonly columns: MCColumn[] = [{ field: 'name', title: 'Name', isShow: true }];
  readonly httpService = { list: () => of({ data: [{ id: 1, name: 'Ana' }], total: 1 }) } as unknown as MCApiRestHttpService<User>;
  readonly isGridDisabled = signal(false);
  readonly searchFieldsKey = signal<string[] | undefined>(undefined);
  readonly page = viewChild.required(MCOdataGridPage);
}

describe('MCOdataGridPage', () => {
  let component: MCOdataGridPage;
  let fixture: ComponentFixture<MCOdataGridPage>;

  beforeEach(async () => {
    const storageSpy = jasmine.createSpyObj('StorageMap', ['get', 'set', 'delete']);
    storageSpy.get.and.returnValue(of(undefined));
    storageSpy.set.and.returnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [MCOdataGridPage],
      providers: [
        provideNoopAnimations(),
        { provide: StorageMap, useValue: storageSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MCOdataGridPage);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('columns', [{ field: 'id', title: 'ID', isShow: true }]);
    fixture.componentRef.setInput('httpService', {
      list: () => of({ data: [{ id: 1 }], total: 1 })
    });
    fixture.detectChanges();
  });

  it('should create and default to TABLE layout', () => {
    expect(component).toBeTruthy();
    expect(component.layoutType()).toBe(MCOdataGridLayoutType.TABLE);
  });

  it('should switch layout between TABLE and GRID', () => {
    component.changeLayout(MCOdataGridLayoutType.GRID);
    expect(component.layoutType()).toBe(MCOdataGridLayoutType.GRID);

    component.changeLayout(MCOdataGridLayoutType.TABLE);
    expect(component.layoutType()).toBe(MCOdataGridLayoutType.TABLE);
  });

  describe('buttons of the layouts', () => {
    const info = ['rgb(14, 165, 233)', 'rgb(255, 255, 255)'];
    const secondary = ['rgb(241, 245, 249)', 'rgb(71, 85, 105)'];
    let users: ComponentFixture<UsersPage>;

    const page = (): HTMLElement => users.nativeElement;
    const button = (name: string): HTMLButtonElement => page().querySelector(`button[aria-label="${name}"]`)!;
    const press = (name: string): void => {
      button(name).click();
      users.detectChanges();
    };
    const colors = (): string[][] => ['Table', 'Grid'].map((name) => {
      const { backgroundColor, color } = getComputedStyle(button(name));
      return [backgroundColor, color];
    });

    beforeEach(() => {
      users = TestBed.createComponent(UsersPage);
      page().style.cssText = '--p-button-transition-duration: 0s;';
      users.detectChanges();
      users.componentInstance.page().loadItems();
      users.detectChanges();
    });

    it('should be plain HTML with their name and their icon, and not send the form that contains them', () => {
      const parts = ['Table', 'Grid'].map((name) => {
        const icon = button(name).querySelector('.pi');
        return [button(name).type, icon?.className, icon?.getAttribute('aria-hidden')];
      });

      expect(page().querySelector('p-button')).toBeNull();
      expect(parts).toEqual([['button', 'mc-button-icon pi pi-list', 'true'], ['button', 'mc-button-icon pi pi-table', 'true']]);
    });

    it('should show the items as a table or as a grid, and highlight the chosen one', () => {
      const shown = (): Array<boolean | string[]> => [
        !!page().querySelector('mc-table'), Array.from(page().querySelectorAll('.user')).map(({ textContent }) => textContent ?? '')
      ];
      expect(shown()).toEqual([true, []]);
      expect(colors()).toEqual([info, secondary]);

      press('Grid');
      expect(shown()).toEqual([false, ['Ana']]);
      expect(colors()).toEqual([secondary, info]);

      press('Table');
      expect(shown()).toEqual([true, []]);
      expect(colors()).toEqual([info, secondary]);
    });

    it('should not be there when the grid is turned off', () => {
      users.componentInstance.isGridDisabled.set(true);
      users.detectChanges();

      expect([button('Table'), button('Grid')]).toEqual([null!, null!]);
    });

    it('should have the size of the others, with the icon in the center', () => {
      ['Table', 'Grid'].forEach((name) => {
        const [box, icon] = [button(name), button(name).querySelector('.pi')!].map((element) => element.getBoundingClientRect());

        expect([box.width, box.height]).withContext(name).toEqual([36, 35]);
        expect(icon.left + icon.width / 2 - box.left).withContext(name).toBeCloseTo(18, 1);
      });
    });

    it('should have their dark look', () => {
      page().style.setProperty('color-scheme', 'dark');

      expect(colors()).toEqual([['rgb(56, 189, 248)', 'rgb(8, 47, 73)'], ['rgb(39, 39, 42)', 'rgb(212, 212, 216)']]);
    });

    it('should show a ring of their own color when the keyboard focuses them', () => {
      const rings = ['Table', 'Grid'].map((name) => {
        button(name).focus({ focusVisible: true } as FocusOptions);
        const { outlineColor, outlineOffset, outlineStyle, outlineWidth } = getComputedStyle(button(name));
        return [outlineStyle, outlineWidth, outlineOffset, outlineColor];
      });

      expect(rings).toEqual([['solid', '1px', '2px', 'rgb(14, 165, 233)'], ['solid', '1px', '2px', 'rgb(71, 85, 105)']]);
    });

    it('should follow the theme of the application', () => {
      page().style.cssText += `
        --p-button-info-background: rgb(1, 1, 1); --p-button-info-color: rgb(2, 2, 2);
        --p-button-secondary-background: rgb(3, 3, 3); --p-button-secondary-color: rgb(4, 4, 4);`;

      expect(colors()).toEqual([['rgb(1, 1, 1)', 'rgb(2, 2, 2)'], ['rgb(3, 3, 3)', 'rgb(4, 4, 4)']]);
    });
  });

  describe('paginator of the grid', () => {
    let users: ComponentFixture<UsersPage>;
    let list: jasmine.Spy;

    const element = (selector: string): HTMLElement => users.nativeElement.querySelector(selector);
    const click = (selector: string): void => {
      element(selector).click();
      users.detectChanges();
    };
    const currentPage = (): string => element('[aria-current="page"]').textContent!.trim();

    beforeEach(() => {
      users = TestBed.createComponent(UsersPage);
      users.detectChanges();
      const page = users.componentInstance.page();
      list = spyOn(page.httpService(), 'list').and.callFake(() => of({ data: [{ id: 1, name: 'Ana' }], total: 95, per_page: page.data.top! }));
      page.data.top = 10;
      page.loadItems();
      page.changeLayout(MCOdataGridLayoutType.GRID);
      users.detectChanges();
      list.calls.reset();
    });

    it('should load the page and the page size that the user chooses', () => {
      click('.p-paginator-next');
      expect(list.calls.mostRecent().args[0]).toContain('$top=10&$skip=10');
      expect(currentPage()).toBe('2');

      click('.p-select');
      const sizes = Array.from(element('[role="listbox"]').children).map(({ textContent }) => textContent!.trim());
      expect(sizes).toEqual(['5', '10', '20', '50']);

      click('[role="option"][aria-label="5"]');
      expect(list.calls.mostRecent().args[0]).toContain('$top=5&$skip=10');
      expect(currentPage()).toBe('3');
      expect(list).toHaveBeenCalledTimes(2);
    });

    it('should be laid out as part of the page, as before', () => {
      const [box, paginator] = ['.odata-grid-paginator', 'p-paginator'].map(selector => element(selector).getBoundingClientRect());
      expect(getComputedStyle(element('mc-paginator')).display).toBe('contents');
      expect(paginator.left + paginator.width / 2).toBeCloseTo(box.left + box.width / 2, 0);
    });
  });

  describe('page when the layout changes', () => {
    const { TABLE, GRID } = MCOdataGridLayoutType;
    const TOTAL = 95;
    let users: ComponentFixture<UsersPage>;
    let list: jasmine.Spy;
    let hasPageSize: boolean;

    const element = (selector: string): HTMLElement => users.nativeElement.querySelector(selector);
    const page = (): MCOdataGridPage => users.componentInstance.page();
    const click = (selector: string): void => {
      element(selector).click();
      users.detectChanges();
    };
    const show = (layout: MCOdataGridLayoutType): void => click(`button[aria-label="${layout === GRID ? 'Grid' : 'Table'}"]`);
    const chooseSize = (size: number): void => {
      click('.p-select');
      click(`[role="option"][aria-label="${size}"]`);
    };
    /** Page and page size of the paginator, and the first record that is shown. */
    const state = (): string[] => [
      element('[aria-current="page"]').textContent!.trim(), element('.p-select-label').textContent!.trim(),
      element('.user, tbody td').textContent!.trim()
    ];
    const lastRequest = (): string => list.calls.mostRecent().args[0];

    beforeEach(() => {
      hasPageSize = true;
      users = TestBed.createComponent(UsersPage);
      users.detectChanges();
      page().onChangeColumns([{ field: 'name', title: 'Name' }]);
      list = spyOn(page().httpService(), 'list').and.callFake((query?: string) => {
        const params = new URLSearchParams(query);
        const [top, skip] = [Number(params.get('$top')), Number(params.get('$skip') ?? 0)];
        const data = Array.from({ length: Math.min(top, TOTAL - skip) }, (_, i) => ({ id: skip + i, name: `User ${skip + i}` }));
        return of({ data, total: TOTAL, ...(hasPageSize ? { per_page: top } : {}) });
      });
      page().loadItems();
      users.detectChanges();
    });

    [{ name: 'from the table to the grid', from: TABLE, to: GRID }, { name: 'from the grid to the table', from: GRID, to: TABLE }].forEach(({ name, from, to }) => {
      [true, false].forEach((withSize) => {
        it(`should keep the page and the page size ${name}, ${withSize ? 'with' : 'without'} the page size in the response`, () => {
          hasPageSize = withSize;
          show(from);
          chooseSize(5);
          click('.p-paginator-next');
          expect(state()).toEqual(['2', '5', 'User 5']);
          list.calls.reset();

          show(to);
          expect(state()).toEqual(['2', '5', 'User 5']);
          show(from);
          expect(state()).toEqual(['2', '5', 'User 5']);
          expect(list).not.toHaveBeenCalled();
        });
      });

      it(`should ask for the right page with every button after going ${name}`, () => {
        const requests = [['next', '$top=5&$skip=15', '4'], ['prev', '$top=5&$skip=5', '2'], ['last', '$top=5&$skip=90', '19'], ['first', '$top=5&$filter', '1']];
        show(from);
        chooseSize(5);

        requests.forEach(([button, query, current]) => {
          page().onPage({ first: 10, rows: 5 });
          users.detectChanges();
          show(to);
          click(`.p-paginator-${button}`);
          expect(lastRequest()).withContext(button).toContain(query);
          expect(state()[0]).withContext(button).toBe(current);
          show(from);
          expect(state()[0]).withContext(button).toBe(current);
        });
      });
    });

    [TABLE, GRID].forEach((layout) => {
      it(`should go back to the first page when the user searches or filters in the ${MCOdataGridLayoutType[layout]}`, () => {
        users.componentInstance.searchFieldsKey.set(['name']);
        show(layout);
        [() => page().onSearch('User'), () => page().onSearch(''), () => page().onFilter([])].forEach((change) => {
          page().onPage({ first: 10, rows: 5 });
          users.detectChanges();
          expect(state()).toEqual(['3', '5', 'User 10']);

          change();
          users.detectChanges();
          expect(state()).toEqual(['1', '5', 'User 0']);
          expect(lastRequest()).not.toContain('$skip');
        });
      });
    });

    it('should stay in the page when there is nothing to search in, because the records do not change', () => {
      page().onPage({ first: 10, rows: 5 });
      list.calls.reset();
      page().onSearch('User');
      users.detectChanges();

      expect(list).not.toHaveBeenCalled();
      expect(state()).toEqual(['3', '5', 'User 10']);
    });

    it('should go back to the first page when the user sorts, also in the grid', () => {
      page().onPage({ first: 10, rows: 5 });
      users.detectChanges();
      page().onSort({ field: 'name', order: 1 });
      users.detectChanges();
      expect(state()).toEqual(['1', '5', 'User 0']);

      show(GRID);
      expect(state()).toEqual(['1', '5', 'User 0']);
    });
  });

  it('should ask the user before deleting', () => {
    const deleteSpy = spyOn(component, 'onDelete');
    component.onClickRemove(9);
    fixture.detectChanges();
    const dialog = document.querySelector('[role="alertdialog"]')!;
    expect(dialog.textContent).toContain('Delete Confirmation');
    expect(deleteSpy).not.toHaveBeenCalled();

    Array.from(dialog.querySelectorAll('button')).find(({ textContent }) => textContent === 'Yes')!.click();
    fixture.detectChanges();
    expect(deleteSpy).toHaveBeenCalledOnceWith(9);
  });
});
