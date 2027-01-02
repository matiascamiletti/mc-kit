import { ChangeDetectionStrategy, Component, input, model, output, ViewEncapsulation } from '@angular/core';
import { MCTablePageEvent } from '../../entities/table-events';
import { ROWS_PER_PAGE_OPTIONS } from '../../internal/paginator/page-math';
import { TablePaginator } from '../../internal/paginator/paginator.component';
import { ThemeLayer } from '../../internal/theme-layer.directive';

/**
 * The paginator of the table, to use it with any other content. It remembers the page and the page size that the
 * user chooses.
 *
 * Inside it, the `p-*` tag and class names are kept on purpose, as in the table: applications use them in their CSS.
 */
@Component({
  selector: 'mc-paginator',
  imports: [TablePaginator],
  templateUrl: './paginator.component.html',
  styleUrl: './paginator.component.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class MCPaginator extends ThemeLayer {
  /** Index of the first record of the page. */
  first = model<number>(0);
  /** Page size. */
  rows = model.required<number>();
  totalRecords = input.required<number>();
  rowsPerPageOptions = input<readonly number[]>(ROWS_PER_PAGE_OPTIONS);

  /** The user has asked for another page or another page size. */
  onPageChange = output<MCTablePageEvent>();

  protected changePage(event: MCTablePageEvent) {
    this.first.set(event.first);
    this.rows.set(event.rows);
    this.onPageChange.emit(event);
  }
}
