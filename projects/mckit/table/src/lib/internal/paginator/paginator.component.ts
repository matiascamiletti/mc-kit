import { ChangeDetectionStrategy, Component, computed, input, OnChanges, output, SimpleChanges } from '@angular/core';
import { MCTablePageEvent } from '../../entities/table-events';
import { TableIcon } from '../icon/icon.component';
import { RowsSelect } from '../rows-select/rows-select.component';
import { pageCount, pageIndex, pageLinks } from './page-math';

const NUMBER_FORMAT = new Intl.NumberFormat(undefined, { useGrouping: false });

@Component({
  selector: 'p-paginator',
  imports: [TableIcon, RowsSelect],
  templateUrl: './paginator.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { class: 'p-paginator p-component' },
})
export class TablePaginator implements OnChanges {
  readonly first = input.required<number>();
  readonly rows = input.required<number>();
  readonly total = input.required<number>();
  readonly rowsPerPageOptions = input.required<readonly number[]>();

  readonly pageChange = output<MCTablePageEvent>();

  protected readonly page = computed(() => pageIndex(this.first(), this.rows()));
  protected readonly pages = computed(() => pageCount(this.total(), this.rows()));
  protected readonly links = computed(() => pageLinks(this.page(), this.pages()));
  protected readonly empty = computed(() => this.pages() === 0);
  protected readonly isFirstPage = computed(() => this.page() === 0);
  protected readonly isLastPage = computed(() => this.page() === this.pages() - 1);

  ngOnChanges({ total }: SimpleChanges) {
    if (total && this.page() > 0 && this.total() && this.first() >= this.total()) {
      // The current page no longer exists. Emitting has to wait until this check finishes.
      Promise.resolve().then(() => this.goTo(this.page() - 1));
    }
  }

  protected goTo(page: number) {
    if (page >= 0 && page < this.pages()) this.emitPage(page, this.rows());
  }

  protected onRowsChange(rows: number) {
    this.emitPage(pageIndex(this.first(), rows), rows);
  }

  protected format(value: number): string {
    return NUMBER_FORMAT.format(value);
  }

  private emitPage(page: number, rows: number) {
    this.pageChange.emit({ first: page * rows, rows });
  }
}
