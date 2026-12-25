import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { IconName } from '../icon/icon-paths';
import { TableIcon } from '../icon/icon.component';
import { TableView } from './table-view.component';

@Component({
  selector: 'p-sorticon',
  imports: [TableIcon],
  template: `<svg class="p-datatable-sort-icon" [mcTableIcon]="icon()"></svg>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SortIcon {
  private readonly table = inject(TableView);

  readonly field = input.required<string>();

  protected readonly icon = computed((): IconName => {
    const { field, order } = this.table.activeSort();
    if (field !== this.field() || !order) return 'sort-alt';
    return order === 1 ? 'sort-amount-up-alt' : 'sort-amount-down';
  });
}
