import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender, ChangeDetectionStrategy, Component, computed, contentChild, DoCheck, DOCUMENT, inject, input,
  linkedSignal, OnChanges, output, signal, SimpleChanges, TemplateRef, ViewEncapsulation,
} from '@angular/core';
import {
  MCTablePageEvent, MCTableRowSelectEvent, MCTableRowUnselectEvent, MCTableSelectionMode, MCTableSortEvent,
} from '../../entities/table-events';
import { TablePaginator } from '../paginator/paginator.component';
import {
  EMPTY_SELECTION, RowSelectionChange, RowSelectionState, selectAllRows, selectRowRange, toggleRow,
} from '../row-selection';
import { followThemeLayer, TableStyleVariant } from '../style-layer';
import { uniqueId } from '../unique-id';

type SortState = { readonly field: string | undefined; readonly order: number };

const ROWS_PER_PAGE_OPTIONS: readonly number[] = [5, 10, 20, 50];
const DEFAULT_SORT_ORDER = 1;

/**
 * Presentation and state (page, sort, selection) of the table. Data is always lazy: it only shows the rows
 * it receives and asks for the rest through its outputs.
 *
 * The `p-*` tag and class names are kept on purpose: applications use them to customize the table.
 */
@Component({
  selector: 'p-table',
  imports: [NgTemplateOutlet, TablePaginator],
  templateUrl: './table-view.component.html',
  styleUrl: './table-view.component.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Eager,
  host: {
    class: 'p-component p-datatable',
    '[class.p-datatable-hoverable]': '!!selectionMode()',
    '[attr.data-mc-table]': 'styleVariant()',
  },
})
export class TableView implements OnChanges, DoCheck {
  private readonly document = inject(DOCUMENT);

  readonly rows = input.required<readonly any[]>();
  readonly total = input.required<number>();
  readonly pageSizeInput = input.required<number>({ alias: 'pageSize' });
  readonly paginator = input(true);
  readonly sortField = input<string>();
  readonly sortOrder = input(DEFAULT_SORT_ORDER);
  readonly selectionMode = input<MCTableSelectionMode | null>();

  readonly page = output<MCTablePageEvent>();
  readonly sortChange = output<MCTableSortEvent>();
  readonly rowSelect = output<MCTableRowSelectEvent>();
  readonly rowUnselect = output<MCTableRowUnselectEvent>();

  protected readonly header = contentChild.required<TemplateRef<unknown>>('header');
  protected readonly body = contentChild.required<TemplateRef<unknown>>('body');

  protected readonly tableId = `${uniqueId('mc-table')}-table`;
  protected readonly rowsPerPageOptions = ROWS_PER_PAGE_OPTIONS;
  protected readonly styleVariant = signal<TableStyleVariant>('');

  protected readonly first = signal(0);
  protected readonly pageSize = linkedSignal(() => this.pageSizeInput());

  private currentSort: SortState = { field: undefined, order: DEFAULT_SORT_ORDER };
  /** Sort shown in the headers. It only moves once the new sort has been emitted. */
  readonly activeSort = signal<SortState>(this.currentSort);

  private readonly selectionState = signal<RowSelectionState>(EMPTY_SELECTION);
  readonly selection = computed(() => this.selectionState().selection);
  readonly anchorIndex = computed(() => this.selectionState().anchorIndex);

  constructor() {
    // The theme may be added to the page while the first view is being rendered.
    afterNextRender(() => this.followTheme());
  }

  ngOnChanges({ sortField, sortOrder }: SimpleChanges) {
    if (sortField) this.applySortInput({ ...this.currentSort, field: sortField.currentValue }, sortField.firstChange);
    if (sortOrder) this.applySortInput({ ...this.currentSort, order: sortOrder.currentValue }, sortOrder.firstChange);
  }

  ngDoCheck() {
    // Applications may also load their theme later on.
    if (!this.styleVariant()) this.followTheme();
  }

  /** Rows are read on every check, because applications may update the response in place. */
  protected visibleRows(): readonly any[] {
    return this.paginator() ? this.rows().slice(0, this.pageSize()) : this.rows();
  }

  /** Rows are their own identity: a different object always gets fresh cells, without mixing their state. */
  protected trackRow(row: any): any {
    return row;
  }

  protected rowIndex(position: number): number {
    return this.firstRowIndex() + position;
  }

  protected onPageChange(event: MCTablePageEvent) {
    this.first.set(event.first);
    this.pageSize.set(event.rows);
    this.resetAnchor();
    this.page.emit({ first: event.first, rows: event.rows });
  }

  sortBy(field: string | undefined) {
    const { field: currentField, order } = this.currentSort;
    this.currentSort = { field, order: field === currentField ? order * -1 : DEFAULT_SORT_ORDER };
    this.first.set(0);
    this.resetAnchor();
    this.emitSort();
  }

  toggleRow(originalEvent: Event, row: any, index: number) {
    const mode = this.selectionMode();
    if (mode) this.applySelection(originalEvent, toggleRow(this.selectionState(), mode, row, index));
  }

  /** Extends the selection up to `index`, or toggles the row when there is no starting point yet. */
  extendSelection(originalEvent: Event, row: any, index: number) {
    if (this.selectionMode() !== 'multiple' || this.anchorIndex() === null) {
      this.toggleRow(originalEvent, row, index);
      return;
    }
    this.applySelection(originalEvent, this.rangeTo(this.selectionState(), index));
  }

  /** Selects every visible row between `index` and the start or the end of the page. */
  selectToEdge(originalEvent: Event, index: number, edge: 'first' | 'last') {
    if (this.selectionMode() !== 'multiple') return;
    const lastPosition = this.visibleRows().length - 1;
    const target = this.rowIndex(edge === 'first' ? 0 : lastPosition);
    this.applySelection(originalEvent, this.rangeTo({ ...this.selectionState(), anchorIndex: index, rangeIndex: null }, target));
  }

  selectAll(originalEvent: Event) {
    this.applySelection(originalEvent, selectAllRows(this.selectionState(), this.visibleRows()));
  }

  private followTheme() {
    this.styleVariant.set(followThemeLayer(this.document));
  }

  private rangeTo(state: RowSelectionState, index: number): RowSelectionChange {
    return selectRowRange(state, this.visibleRows(), index, this.firstRowIndex());
  }

  private firstRowIndex(): number {
    return this.paginator() ? this.first() : 0;
  }

  private applySelection(originalEvent: Event, { state, events }: RowSelectionChange) {
    this.selectionState.set(state);
    events.forEach(({ kind, data, index }) => {
      const event = { originalEvent, data, type: 'row', ...(index === undefined ? {} : { index }) };
      (kind === 'select' ? this.rowSelect : this.rowUnselect).emit(event);
    });
  }

  private resetAnchor() {
    this.selectionState.update(state => ({ ...state, anchorIndex: null, rangeIndex: null }));
  }

  private applySortInput(sort: SortState, firstChange: boolean) {
    this.currentSort = sort;
    if (firstChange) {
      this.activeSort.set(sort);
      return;
    }
    this.emitSort();
  }

  private emitSort() {
    const { field, order } = this.currentSort;
    if (!field || !order) return;
    this.activeSort.set({ field, order });
    this.sortChange.emit({ field, order });
  }
}
