import { computed, Directive, DOCUMENT, inject, input } from '@angular/core';
import { usesActivationKeys } from '../interactive-target';
import { TableView } from './table-view.component';

@Directive({
  selector: 'th[mcSortableColumn]',
  host: {
    class: 'p-datatable-sortable-column',
    role: 'columnheader',
    tabindex: '0',
    '[class.p-datatable-column-sorted]': 'sorted()',
    '[attr.aria-sort]': 'ariaSort()',
    '(click)': 'onClick()',
    '(keydown.enter)': 'onKey($event)',
    '(keydown.space)': 'onKey($event)',
  },
})
export class SortableColumn {
  private readonly table = inject(TableView);
  private readonly document = inject(DOCUMENT);

  readonly field = input.required<string | undefined>({ alias: 'mcSortableColumn' });

  protected readonly sorted = computed(() => !!this.field() && this.table.activeSort().field === this.field());
  protected readonly ariaSort = computed(() => {
    if (!this.sorted()) return 'none';
    return this.table.activeSort().order === 1 ? 'ascending' : 'descending';
  });

  protected onClick() {
    this.table.sortBy(this.field());
    this.document.getSelection()?.removeAllRanges();
  }

  protected onKey(event: Event) {
    // A control inside the header turns these keys into a click, which already sorts.
    if (usesActivationKeys(event)) return;
    this.onClick();
    event.preventDefault();
  }
}
