import { Component, ChangeDetectionStrategy, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { StorageMap } from '@ngx-pwa/local-storage';
import { config as rxjsConfig, of, throwError } from 'rxjs';
import { MCOdataPage } from './odata-page.component';
import { MCFilter, MCConditionResult, MCResultFilter } from '@mckit/filter';
import { MCConfirmDialogComponent, MCToastComponent, MCToastMessage, MCToastService } from '@mckit/core';
import { MCLoaderService } from '@mckit/loader';
import { MCOdataTableComponent } from '../../components/odata-table.component';
import { MCOdataSignalTableComponent } from '../../components/odata-signal-table.component';

@Component({
  selector: 'test-concrete-odata-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ''
})
class ConcreteOdataTableComponent extends MCOdataTableComponent<{ id: number; name: string }> {}

@Component({
  selector: 'test-concrete-odata-signal-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ''
})
class ConcreteOdataSignalTableComponent extends MCOdataSignalTableComponent<{ id: number; name: string }> {}

describe('MCOdataPage & Table Base Components', () => {
  let component: MCOdataPage;
  let fixture: ComponentFixture<MCOdataPage>;
  let mockHttpService: any;
  let storageSpy: jasmine.SpyObj<StorageMap>;

  beforeEach(async () => {
    storageSpy = jasmine.createSpyObj('StorageMap', ['get', 'set', 'delete']);
    storageSpy.get.and.returnValue(of(undefined));
    storageSpy.set.and.returnValue(of(undefined));

    mockHttpService = {
      list: jasmine.createSpy('list').and.returnValue(of({ data: [{ id: 1, name: 'Row 1' }], total: 1 })),
      delete: jasmine.createSpy('delete').and.returnValue(of({}))
    };

    await TestBed.configureTestingModule({
      imports: [MCOdataPage, ConcreteOdataTableComponent, ConcreteOdataSignalTableComponent],
      providers: [
        provideNoopAnimations(),
        { provide: StorageMap, useValue: storageSpy },
        MCLoaderService
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MCOdataPage);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('columns', [
      { field: 'id', title: 'ID', isShow: true, isSortDefault: true, isSortDescDefault: true },
      { field: 'name', title: 'Name', isShow: true }
    ]);
    fixture.componentRef.setInput('searchFieldsKey', ['name']);
    fixture.componentRef.setInput('httpService', mockHttpService);
    fixture.detectChanges();
  });

  it('should create and initialize default sort', () => {
    expect(component).toBeTruthy();
    expect(component.sortField()).toBe('id');
    expect(component.sortOrder()).toBe(-1);
  });

  it('should handle pagination, sorting, searching, and filtering', () => {
    component.onPage({ first: 10, rows: 10 });
    expect(component.data.skip).toBe(10);
    expect(mockHttpService.list).toHaveBeenCalled();

    component.onPageOnly({ first: 20, rows: 10 });
    expect(component.data.skip).toBe(20);

    component.onSort({ field: 'name', order: 1 });
    expect(component.sortField()).toBe('name');
    expect(component.sortOrder()).toBe(1);
    expect(component.data.orderBy).toBe('name asc');

    component.onSort({ field: 'name', order: -1 });
    expect(component.sortOrder()).toBe(-1);
    expect(component.data.orderBy).toBe('name desc');

    component.onSearch('alice+bob');
    expect(component.data.filters.postpend).toBe("contains(name, 'alice%2Bbob')");

    component.onSearch('');
    expect(component.data.filters.postpend).toBeUndefined();

    const rf = new MCResultFilter();
    rf.filter = MCFilter.text({ title: 'Name', key: 'name' });
    rf.condition = MCConditionResult.EQUALS;
    rf.value = 'Alice';
    component.onFilter([rf]);
    expect(component.data.filters.odata).toBe("name eq 'Alice'");
  });

  it('should go back to the first page, also in the paginator, when the user searches or filters', () => {
    mockHttpService.list.and.returnValue(of({ data: [{ id: 1, name: 'Row 1' }], total: 50, per_page: 10 }));
    const currentPage = () => fixture.nativeElement.querySelector('[aria-current="page"]').textContent.trim();
    component.loadItems();
    fixture.detectChanges();

    [() => component.onSearch('Row'), () => component.onFilter([])].forEach((change) => {
      fixture.nativeElement.querySelector('.p-paginator-next').click();
      fixture.detectChanges();
      expect(currentPage()).toBe('2');
      expect(mockHttpService.list.calls.mostRecent().args[0]).toContain('$skip=10');

      change();
      fixture.detectChanges();
      expect(currentPage()).toBe('1');
      expect(mockHttpService.list.calls.mostRecent().args[0]).not.toContain('$skip');
    });
  });

  it('should handle column changes, delete, row events, and toggleMoreOptions', () => {
    component.onChangeColumns([{ field: 'id', title: 'ID' }]);
    expect(component.selectedColumns().length).toBe(1);

    component.onDelete(5);
    expect(mockHttpService.delete).toHaveBeenCalledWith(5);

    expect(component.isShowMoreOptions()).toBeFalse();
    component.toggleMoreOptions();
    expect(component.isShowMoreOptions()).toBeTrue();

    const selectSpy = spyOn(component.onRowSelect, 'emit');
    const unselectSpy = spyOn(component.onRowUnselect, 'emit');
    const clickSpy = spyOn(component.onRowClick, 'emit');

    component.onRowSelectChange({ originalEvent: new Event('click'), data: { id: 1 } });
    expect(selectSpy).toHaveBeenCalled();

    component.onRowUnselectChange({ originalEvent: new Event('click'), data: { id: 1 } });
    expect(unselectSpy).toHaveBeenCalled();

    component.onRowClickChange({ id: 1 });
    expect(clickSpy).toHaveBeenCalledWith({ id: 1 });
  });

  describe('confirmation before deleting', () => {
    const dialogs = () => document.querySelectorAll('[role="alertdialog"]');
    const click = (name: string) => {
      Array.from(dialogs()[0].querySelectorAll('button')).find(({ textContent }) => textContent === name)!.click();
      fixture.detectChanges();
    };

    afterEach(() => fixture.destroy());

    it('should only delete when the user accepts', () => {
      component.onClickRemove(9);
      fixture.detectChanges();
      expect(dialogs()[0].textContent).toContain('Delete Confirmation');
      expect(dialogs()[0].textContent).toContain('Are you sure that you want to proceed?');
      click('No');
      expect(mockHttpService.delete).not.toHaveBeenCalled();

      component.onClickRemove(9);
      fixture.detectChanges();
      click('Yes');
      expect(mockHttpService.delete).toHaveBeenCalledOnceWith(9);
    });

    it('should be asked in the page, and not in the window of the application too', () => {
      const application = TestBed.createComponent(MCConfirmDialogComponent);
      component.onClickRemove(9);
      fixture.detectChanges();
      application.detectChanges();
      expect(dialogs().length).toBe(1);
    });

    it('should be asked by the tables in the window of the application, without adding a provider', () => {
      const application = TestBed.createComponent(MCConfirmDialogComponent);
      const tables: Type<ConcreteOdataTableComponent | ConcreteOdataSignalTableComponent>[] = [ConcreteOdataTableComponent, ConcreteOdataSignalTableComponent];
      tables.forEach((table, index) => {
        const { componentInstance } = TestBed.createComponent(table);
        componentInstance.httpService = mockHttpService;
        componentInstance.onRemoveConfirm(index);
        application.detectChanges();
        expect(mockHttpService.delete).not.toHaveBeenCalledWith(index);
        click('Yes');
        application.detectChanges();
        expect(mockHttpService.delete).toHaveBeenCalledWith(index);
      });
      application.destroy();
    });
  });

  describe('button of small screens', () => {
    const button = () =>
      Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button')).find(({ textContent }) => textContent?.trim() === 'More options');
    /** What the button shows: the search, the filters, the columns and the templates of the application. */
    const options = (): Element => fixture.nativeElement.querySelector('mc-search-field').parentElement;

    it('should show the options of the page in its place when the user clicks on it', () => {
      expect(options()).toHaveClass('hidden');

      button()!.click();
      fixture.detectChanges();
      expect(button()).toBeUndefined();
      expect(options()).not.toHaveClass('hidden');
    });

    it('should not be there when it is turned off, and then the options of the page are always shown', () => {
      fixture.componentRef.setInput('hasMoreOptions', false);
      fixture.detectChanges();
      expect(button()).toBeUndefined();
      expect(options()).not.toHaveClass('hidden');
    });

    it('should not submit the form that contains it', () => {
      expect(button()!.type).toBe('button');
    });

    it('should look like a link, even without the styles of the application', () => {
      fixture.nativeElement.style.cssText = 'font-family: monospace; font-feature-settings: "tnum"';
      const { color, cursor, backgroundColor, borderTopColor, padding, borderTopLeftRadius, fontFamily, fontFeatureSettings, fontSize, fontWeight } = getComputedStyle(button()!);
      expect([color, cursor]).toEqual(['rgb(16, 185, 129)', 'pointer']);
      expect([backgroundColor, borderTopColor]).toEqual(['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0)']);
      expect([padding, borderTopLeftRadius]).toEqual(['6px 10px', '6px']);
      expect([fontFamily, fontFeatureSettings, fontSize, fontWeight]).toEqual(['monospace', '"tnum"', '14px', '500']);
    });

    it('should show that it has the focus of the keyboard', () => {
      fixture.nativeElement.style.setProperty('--p-button-transition-duration', '0s');
      button()!.focus({ focusVisible: true });
      const { outlineStyle, outlineWidth, outlineOffset, outlineColor } = getComputedStyle(button()!);
      expect([outlineStyle, outlineWidth, outlineOffset, outlineColor]).toEqual(['solid', '1px', '2px', 'rgb(16, 185, 129)']);
    });

    it('should have the shared styles of the buttons, so the rule of the README for the Material presets shows its focus too', () => {
      const rule = document.head.appendChild(document.createElement('style'));
      rule.textContent = 'button.mc-button:focus-visible { background: var(--mc-button-active-background, color-mix(in srgb, var(--p-primary-color), transparent 84%)); border-color: var(--mc-button-focus-border-color, var(--mc-button-active-border-color, var(--mc-button-border-color, transparent))); }';
      fixture.nativeElement.style.cssText = '--p-button-transition-duration: 0s; --p-primary-color: rgb(16, 185, 129)';
      const more = button()!;
      more.focus({ focusVisible: true });
      const { backgroundColor } = getComputedStyle(more);
      rule.remove();

      expect(more.className).toBe('mc-button mc-button-link w-full');
      expect(backgroundColor).toMatch(/ \/ 0\.16\)$/);
    });

    it('should follow the theme of the application', () => {
      const color = () => getComputedStyle(button()!).color;
      fixture.nativeElement.style.setProperty('--p-button-transition-duration', '0s');
      fixture.nativeElement.style.setProperty('--p-primary-color', 'rgb(1, 2, 3)');
      expect(color()).toBe('rgb(1, 2, 3)');

      fixture.nativeElement.style.setProperty('--p-button-link-color', 'rgb(4, 5, 6)');
      expect(color()).toBe('rgb(4, 5, 6)');
    });

    it('should not be reached by the classes that an application has for its own things', () => {
      const style = document.createElement('style');
      style.textContent = '.rounded-link, .px-link-x, .py-link-y, .font-inherit, .text-link-size, .font-link, .text-link { visibility: hidden }';
      fixture.nativeElement.append(style);
      expect(getComputedStyle(button()!).visibility).toBe('visible');
    });

    it('should leave the layout of the page to the Tailwind of the application', () => {
      const content: HTMLElement = fixture.nativeElement.querySelector('.odata-content');
      expect(getComputedStyle(content).paddingLeft).toBe('0px');
      expect(getComputedStyle(button()!.parentElement!).display).toBe('block');
      expect(getComputedStyle(options()).display).toBe('block');
    });
  });

  describe('errors', () => {
    const failure = { error: { message: 'Server Failure' } };
    const previousHandler = rxjsConfig.onUnhandledError;

    // The error is also thrown, for the application.
    beforeEach(() => rxjsConfig.onUnhandledError = () => {});
    afterEach(async () => {
      await new Promise(resolve => setTimeout(resolve));
      rxjsConfig.onUnhandledError = previousHandler;
    });

    it('should be shown in the toast of the page, and not in the one of the application', () => {
      const application = TestBed.createComponent(MCToastComponent);
      application.detectChanges();
      mockHttpService.list.and.returnValue(throwError(() => failure));
      component.loadItems();
      fixture.detectChanges();
      application.detectChanges();

      expect(fixture.nativeElement.querySelector('mc-toast [role=alert]').textContent).toBe('An error has occurredServer Failure');
      expect(application.nativeElement.querySelector('[role=alert]')).toBeNull();
    });

    it('should reach the toast of the application from the tables, without adding a provider', () => {
      const messages: MCToastMessage[] = [];
      TestBed.inject(MCToastService).messages$.subscribe(message => messages.push(message));
      mockHttpService.list.and.returnValue(throwError(() => failure));
      const tables: Type<ConcreteOdataTableComponent | ConcreteOdataSignalTableComponent>[] = [ConcreteOdataTableComponent, ConcreteOdataSignalTableComponent];
      tables.forEach(table => {
        const { componentInstance } = TestBed.createComponent(table);
        componentInstance.httpService = mockHttpService;
        componentInstance.loadItems();
      });

      expect(messages).toEqual([{ severity: 'error', detail: 'Server Failure' }, { severity: 'error', detail: 'Server Failure' }]);
    });
  });

  it('should test MCOdataTableComponent and MCOdataSignalTableComponent methods', () => {
    const tableFixture = TestBed.createComponent(ConcreteOdataTableComponent);
    const tableComp = tableFixture.componentInstance;
    tableComp.httpService = mockHttpService;
    tableComp.columns = [{ field: 'id', title: 'ID', isShow: true }];
    tableComp.searchFieldsKey = ['name'];
    tableFixture.detectChanges();

    expect(tableComp.isColumnSelected('id')).toBeTrue();
    tableComp.pageChange({ first: 0, rows: 10 });
    tableComp.sort({ field: 'id', order: -1 });
    tableComp.sort({ field: 'id', order: 1 });
    tableComp.filter({ filters: {} });
    tableComp.search({ target: { value: 'query' } });
    tableComp.search({ target: { value: '' } });
    tableComp.columnsChange({ originalEvent: new Event('change'), value: [] });
    tableComp.onDelete(1);

    const sigFixture = TestBed.createComponent(ConcreteOdataSignalTableComponent);
    const sigComp = sigFixture.componentInstance;
    sigComp.httpService = mockHttpService;
    sigComp.columns = [{ field: 'id', title: 'ID', isShow: true }];
    sigComp.searchFieldsKey = ['name'];
    sigFixture.detectChanges();

    expect(sigComp.isColumnSelected('id')).toBeTrue();
    sigComp.pageChange({ first: 0, rows: 10 });
    sigComp.sort({ field: 'id', order: -1 });
    sigComp.sort({ field: 'id', order: 1 });
    sigComp.filter({ filters: {} });
    sigComp.search({ target: { value: 'query' } });
    sigComp.search({ target: { value: '' } });
    sigComp.columnsChange({ originalEvent: new Event('change'), value: [] });
    sigComp.onDelete(1);
  });
});
