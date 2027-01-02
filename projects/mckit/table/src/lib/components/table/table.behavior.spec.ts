import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCColumn } from '@mckit/core';
import { MCTdTemplateDirective } from '../../directives/td-template.directive';
import { MCThTemplateDirective } from '../../directives/th-template.directive';
import { MCTable } from './table.component';

type Row = { id: number; name: string };
type LoggedEvent = [name: string, value: any];

const makeRows = (count: number, from = 1): Row[] =>
  Array.from({ length: count }, (_, i) => ({ id: from + i, name: `Row ${from + i}` }));

@Component({
  imports: [MCTable, MCThTemplateDirective, MCTdTemplateDirective],
  template: `
    <mc-table [columns]="columns" [response]="response()" [paginator]="paginator()" [selectionMode]="mode()"
      [sortField]="sortField()" [sortOrder]="sortOrder()" [first]="first()" [pageSize]="pageSize()" (onPage)="log('page', $event)" (onSort)="log('sort', $event)"
      (onRowSelect)="log('select', $event)" (onRowUnselect)="log('unselect', $event)" (onRowClick)="log('click', $event)">
      <ng-template mcThTemplate="custom"><b>Custom header</b> <button type="button">filter</button></ng-template>
      <ng-template mcTdTemplate="custom" let-row let-same="row" let-index="rowIndex">
        <span>{{ row.id }}/{{ same.id }}/{{ index }}</span> <button type="button">action</button>
        <div class="p-button"><span><i>icon</i></span></div> <select><option>1</option></select>
      </ng-template>
    </mc-table>`,
})
class Host {
  columns = [
    { field: 'id', title: 'ID', isSortable: true },
    { field: 'name', title: 'Name', isSortable: true },
    { field: 'custom', title: 'Custom' },
    { field: 'hidden', title: 'Hidden', isShow: false },
  ] as MCColumn[];
  response = signal<any>({ data: makeRows(5), total: 50, per_page: 10 });
  paginator = signal(true);
  mode = signal<'single' | 'multiple' | undefined>(undefined);
  sortField = signal<string | undefined>(undefined);
  sortOrder = signal(-1);
  first = signal(0);
  pageSize = signal<number | undefined>(undefined);
  events: LoggedEvent[] = [];
  log(name: string, value: any) { this.events = [...this.events, [name, value]]; }
}

describe('MCTable behaviour', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;

  const all = (selector: string) => Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll(selector));
  const rows = () => all('tbody tr');
  const headers = () => all('th');
  const selectedIds = () => all('tr.p-datatable-row-selected').map(row => Number(row.children[0].textContent));
  const currentPage = () => all('.p-paginator-page-selected')[0].textContent!.trim();
  const takeEvents = () => { const { events } = host; host.events = []; return events; };
  const update = (change: () => void) => { change(); fixture.detectChanges(); };
  const click = (element: HTMLElement, init: MouseEventInit = {}) =>
    update(() => element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init })));
  const press = (element: HTMLElement, code: string, init: KeyboardEventInit = {}) => {
    const key = code === 'Space' ? ' ' : code;
    const event = new KeyboardEvent('keydown', { code, key, bubbles: true, cancelable: true, ...init });
    update(() => element.dispatchEvent(event));
    return event;
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  describe('content', () => {
    it('should print the visible columns, templates and rows', () => {
      expect(headers().map(th => th.textContent!.trim())).toEqual(['ID', 'Name', 'Custom headerfilter']);
      expect(rows()[1].textContent).toContain('2/2/1');
      expect(all('p-sorticon').length).toBe(2);
    });

    it('should reflect in-place changes of the response', () => {
      update(() => {
        host.response().data.push({ id: 6, name: 'New' });
        host.response.update(response => ({ ...response }));
      });
      expect(rows().length).toBe(6);
    });

    it('should show at most one page of rows, or all of them without paginator', () => {
      update(() => host.response.set({ data: makeRows(8), total: 8, per_page: 5 }));
      expect(rows().length).toBe(5);
      update(() => host.paginator.set(false));
      expect(rows().length).toBe(8);
      expect(all('p-paginator')).toEqual([]);
    });

    it('should support an empty response', () => {
      update(() => host.response.set(undefined));
      expect(rows()).toEqual([]);
    });
  });

  describe('paging', () => {
    it('should emit the page and number the rows from it', () => {
      click(all('.p-paginator-next')[0]);
      expect(takeEvents()).toEqual([['page', { first: 10, rows: 10 }]]);
      expect(rows()[0].textContent).toContain('1/1/10');
    });

    it('should go back when the current page disappears', async () => {
      click(all('.p-paginator-last')[0]);
      takeEvents();
      update(() => host.response.set({ data: [], total: 40, per_page: 10 }));
      await fixture.whenStable();
      fixture.detectChanges();
      expect(takeEvents()).toEqual([['page', { first: 30, rows: 10 }]]);
      expect(all('.p-paginator-page-selected')[0].textContent!.trim()).toBe('4');
    });

    it('should follow the page size of the response', () => {
      update(() => host.response.update(response => ({ ...response, per_page: 20 })));
      expect(all('.p-select-label')[0].textContent).toBe('20');
      expect(all('.p-paginator-page').length).toBe(3);
    });

    it('should start in the page of the application, without asking for it', () => {
      fixture = TestBed.createComponent(Host);
      host = fixture.componentInstance;
      host.first.set(20);
      fixture.detectChanges();

      expect(currentPage()).toBe('3');
      expect(rows()[0].textContent).toContain('1/1/20');
      expect(takeEvents()).toEqual([]);

      click(all('.p-paginator-next')[0]);
      expect(takeEvents()).toEqual([['page', { first: 30, rows: 10 }]]);
    });

    it('should follow the page of the application, and remember the one that the user chooses', () => {
      update(() => host.first.set(20));
      expect(currentPage()).toBe('3');
      expect(takeEvents()).toEqual([]);

      click(all('.p-paginator-next')[0]);
      update(() => host.response.update(response => ({ ...response })));
      expect(currentPage()).toBe('4');

      update(() => host.first.set(0));
      expect(currentPage()).toBe('1');
    });

    it('should use the page size of the application only when the response has none', () => {
      update(() => host.pageSize.set(5));
      expect(all('.p-select-label')[0].textContent).toBe('10');

      update(() => host.response.set({ data: makeRows(5), total: 50 }));
      expect(all('.p-select-label')[0].textContent).toBe('5');

      update(() => host.pageSize.set(undefined));
      expect(all('.p-select-label')[0].textContent).toBe('50');
    });
  });

  describe('sorting', () => {
    it('should sort ascending first, then toggle, and go back to the first page', () => {
      click(all('.p-paginator-next')[0]);
      takeEvents();
      click(headers()[0]);
      click(headers()[0]);
      click(headers()[1]);
      expect(takeEvents()).toEqual([
        ['sort', { field: 'id', order: 1 }], ['sort', { field: 'id', order: -1 }], ['sort', { field: 'name', order: 1 }],
      ]);
      expect(headers().map(th => th.getAttribute('aria-sort'))).toEqual(['none', 'ascending', 'none']);
      expect(all('.p-paginator-page-selected')[0].textContent!.trim()).toBe('1');
    });

    it('should show the initial sort without emitting', () => {
      const other = TestBed.createComponent(Host);
      other.componentInstance.sortField.set('id');
      other.detectChanges();
      expect(other.nativeElement.querySelector('th').getAttribute('aria-sort')).toBe('descending');
      expect(other.nativeElement.querySelector('.p-icon-sort-amount-down')).not.toBeNull();
      expect(other.componentInstance.events).toEqual([]);
    });

    it('should emit when the sort inputs change', () => {
      update(() => host.sortField.set('name'));
      update(() => host.sortOrder.set(1));
      update(() => host.sortField.set(undefined));
      expect(takeEvents()).toEqual([['sort', { field: 'name', order: -1 }], ['sort', { field: 'name', order: 1 }]]);
    });

    it('should not emit for columns that are not sortable', () => {
      click(headers()[2]);
      expect(takeEvents()).toEqual([]);
    });

    it('should sort with the keyboard, leaving the controls inside the header alone', () => {
      expect(press(headers()[0], 'Enter', { key: 'Enter' }).defaultPrevented).toBeTrue();
      press(headers()[0], 'Space');
      expect(takeEvents().map(([, value]) => value.order)).toEqual([1, -1]);
      expect(press(headers()[2].querySelector('button')!, 'Space').defaultPrevented).toBeFalse();
    });
  });

  describe('selection', () => {
    it('should only emit the click without selection mode', () => {
      click(rows()[0]);
      expect(takeEvents()).toEqual([['click', { id: 1, name: 'Row 1' }]]);
      expect(selectedIds()).toEqual([]);
    });

    it('should select a single row and emit before the click', () => {
      update(() => host.mode.set('single'));
      click(rows()[0]);
      click(rows()[1]);
      click(rows()[1]);
      const events = takeEvents();
      expect(events.map(([name]) => name)).toEqual(['select', 'click', 'select', 'click', 'unselect', 'click']);
      expect(events[2][1]).toEqual(jasmine.objectContaining({ data: { id: 2, name: 'Row 2' }, type: 'row', index: 1 }));
      expect(events[2][1].originalEvent).toBeInstanceOf(MouseEvent);
      expect(selectedIds()).toEqual([]);
    });

    it('should select several rows and ranges', () => {
      update(() => host.mode.set('multiple'));
      click(rows()[1]);
      click(rows()[3], { shiftKey: true });
      expect(selectedIds()).toEqual([2, 3, 4]);
      const select = takeEvents().filter(([name]) => name === 'select').pop()!;
      expect(select[1].data.map((row: Row) => row.id)).toEqual([2, 3, 4]);
      expect('index' in select[1]).toBeFalse();
      click(rows()[0], { shiftKey: true });
      expect(selectedIds()).toEqual([1, 2]);
    });

    it('should not extend a range from a row of another page when the application changes the page', () => {
      update(() => { host.mode.set('multiple'); host.first.set(10); });
      click(rows()[3]);
      update(() => { host.first.set(0); host.response.set({ data: makeRows(5, 21), total: 50, per_page: 10 }); });
      takeEvents();

      click(rows()[1], { shiftKey: true });
      expect(selectedIds()).toEqual([22]);
    });

    it('should report the right rows for ranges after the first page', () => {
      update(() => host.mode.set('multiple'));
      click(all('.p-paginator-next')[0]);
      update(() => host.response.set({ data: makeRows(5, 11), total: 50, per_page: 10 }));
      click(rows()[0]);
      takeEvents();
      click(rows()[1], { shiftKey: true });
      expect(takeEvents()[0][1].data).toEqual({ id: 11, name: 'Row 11' });
      expect(selectedIds()).toEqual([11, 12]);
    });

    it('should keep the selection when equal rows arrive again or the mode changes', () => {
      update(() => host.mode.set('single'));
      click(rows()[0]);
      update(() => host.response.update(response => structuredClone(response)));
      update(() => host.mode.set('multiple'));
      expect(selectedIds()).toEqual([1]);
      click(rows()[1]);
      expect(selectedIds()).toEqual([1, 2]);
    });

    it('should not select from the controls inside a row', () => {
      update(() => host.mode.set('single'));
      const action = rows()[0].querySelector('button')!;
      click(action);
      expect(takeEvents().map(([name]) => name)).toEqual(['click']);
      expect(press(action, 'Space').defaultPrevented).toBeFalse();
      click(rows()[0].querySelector('.p-button i')!);
      expect(takeEvents().map(([name]) => name)).toEqual(['click']);
    });

    it('should select the row of a native select, leaving Space to it', () => {
      update(() => host.mode.set('single'));
      const select = rows()[0].querySelector('select')!;
      click(select);
      expect(selectedIds()).toEqual([1]);
      expect(press(select, 'Space').defaultPrevented).toBeFalse();
      expect(selectedIds()).toEqual([1]);
      press(select, 'Enter');
      expect(selectedIds()).toEqual([]);
    });
  });

  describe('row keyboard', () => {
    beforeEach(() => {
      update(() => host.mode.set('multiple'));
      rows()[0].focus();
    });

    it('should move the focus between rows', () => {
      const focused = () => rows().indexOf(document.activeElement as HTMLElement);
      press(rows()[0], 'ArrowDown');
      expect(focused()).toBe(1);
      press(rows()[1], 'ArrowUp');
      press(rows()[0], 'ArrowUp');
      expect(focused()).toBe(0);
      press(rows()[0], 'End');
      expect(focused()).toBe(4);
      expect(rows()[4].tabIndex).toBe(0);
      press(rows()[4], 'Home');
      expect(focused()).toBe(0);
    });

    it('should toggle with Enter and Space, and select all with Ctrl + A', () => {
      press(rows()[0], 'Enter');
      press(rows()[1], 'Space');
      expect(selectedIds()).toEqual([1, 2]);
      expect(press(rows()[1], 'KeyA').defaultPrevented).toBeFalse();
      expect(press(rows()[1], 'KeyA', { ctrlKey: true }).defaultPrevented).toBeTrue();
      expect(selectedIds()).toEqual([1, 2, 3, 4, 5]);
    });

    it('should select up to both ends with Ctrl + Shift', () => {
      press(rows()[3], 'End', { ctrlKey: true, shiftKey: true });
      expect(selectedIds()).toEqual([4, 5]);
      press(rows()[1], 'Home', { ctrlKey: true, shiftKey: true });
      expect(selectedIds()).toEqual([1, 2, 4, 5]);
    });

    it('should select up to both ends of the current page', () => {
      click(all('.p-paginator-next')[0]);
      update(() => host.response.set({ data: makeRows(5, 11), total: 50, per_page: 10 }));
      press(rows()[3], 'End', { ctrlKey: true, shiftKey: true });
      expect(selectedIds()).toEqual([14, 15]);
      press(rows()[1], 'Home', { ctrlKey: true, shiftKey: true });
      expect(selectedIds()).toEqual([11, 12, 14, 15]);
    });

    it('should not select ranges in single mode', () => {
      update(() => host.mode.set('single'));
      press(rows()[1], 'End', { ctrlKey: true, shiftKey: true });
      press(rows()[1], 'KeyA', { ctrlKey: true });
      expect(selectedIds()).toEqual([]);
      press(rows()[1], 'Space', { shiftKey: true });
      expect(selectedIds()).toEqual([2]);
    });
  });
});
