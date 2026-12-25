import { computed, Directive, DOCUMENT, ElementRef, inject, input } from '@angular/core';
import { isControlTarget, usesActivationKeys } from '../interactive-target';
import { isRowSelected } from '../row-selection';
import { TableView } from './table-view.component';

const SELECTABLE_ROW = '[data-p-selectable-row="true"]';

@Directive({
  selector: 'tr[mcSelectableRow]',
  host: {
    class: 'p-datatable-selectable-row',
    'data-p-selectable-row': 'true',
    '[class.p-datatable-row-selected]': 'selected()',
    '[attr.tabindex]': 'tabIndex()',
    '(click)': 'onActivate($event)',
    '(keydown)': 'onKeyDown($event)',
  },
})
export class SelectableRow {
  private readonly table = inject(TableView);
  private readonly document = inject(DOCUMENT);
  private readonly element = inject<ElementRef<HTMLTableRowElement>>(ElementRef).nativeElement;

  readonly row = input.required<any>({ alias: 'mcSelectableRow' });
  readonly index = input.required<number>({ alias: 'mcSelectableRowIndex' });

  protected readonly selected = computed(() => isRowSelected(this.table.selection(), this.row()));
  protected readonly tabIndex = computed(() => {
    const anchor = this.table.anchorIndex();
    return anchor === null || anchor === this.index() ? 0 : -1;
  });

  protected onActivate(event: MouseEvent | KeyboardEvent) {
    if (isControlTarget(event) || !this.table.selectionMode()) return;
    if (!event.shiftKey) {
      this.table.toggleRow(event, this.row(), this.index());
      return;
    }
    this.table.extendSelection(event, this.row(), this.index());
    if (this.table.selectionMode() === 'multiple') this.document.getSelection()?.removeAllRanges();
  }

  protected onKeyDown(event: KeyboardEvent) {
    switch (event.code) {
      case 'ArrowDown': return this.moveFocus(event, 'nextElementSibling');
      case 'ArrowUp': return this.moveFocus(event, 'previousElementSibling');
      case 'Home': return this.moveToEdge(event, 'first');
      case 'End': return this.moveToEdge(event, 'last');
      case 'Enter': return this.onActivate(event);
      case 'Space': return this.onSpace(event);
      case 'KeyA': return this.onSelectAll(event);
    }
  }

  private onSpace(event: KeyboardEvent) {
    // Preventing this key would leave the controls inside the row without response.
    if (usesActivationKeys(event)) return;
    this.onActivate(event);
    event.preventDefault();
  }

  private onSelectAll(event: KeyboardEvent) {
    if (!(event.metaKey || event.ctrlKey) || this.table.selectionMode() !== 'multiple') return;
    this.table.selectAll(event);
    event.preventDefault();
  }

  private moveFocus(event: KeyboardEvent, direction: 'nextElementSibling' | 'previousElementSibling') {
    let sibling = this.element[direction];
    while (sibling && !sibling.matches(SELECTABLE_ROW)) sibling = sibling[direction];
    (sibling as HTMLElement | null)?.focus();
    event.preventDefault();
  }

  private moveToEdge(event: KeyboardEvent, edge: 'first' | 'last') {
    const rows = this.element.parentElement?.querySelectorAll<HTMLElement>(`:scope > ${SELECTABLE_ROW}`) ?? [];
    this.focusInsteadOf(rows[edge === 'first' ? 0 : rows.length - 1]);
    if (event.ctrlKey && event.shiftKey) this.table.selectToEdge(event, this.index(), edge);
    event.preventDefault();
  }

  /** Moves the tab stop along with the focus, so leaving and returning to the table lands on the same row. */
  private focusInsteadOf(target: HTMLElement | undefined) {
    if (!target) return;
    this.element.tabIndex = -1;
    target.tabIndex = 0;
    target.focus();
  }
}
