import { CommonModule } from '@angular/common';
import { Component, OnInit, signal, viewChild, ChangeDetectionStrategy } from '@angular/core';
import { TestTableService, Product } from './test-table.service';
import { inject } from '@angular/core';

import { MCConfirmDialogComponent, MCToastComponent, MCTooltipDirective } from '@mckit/core';
import { MCSpinnerComponent } from '@mckit/loader';
import { MCPaginator, MCTable, MCTdTemplateDirective, MCThTemplateDirective } from '@mckit/table';
import { MCConfigFilter, MCFilter, MCFilterButton, MCFilterOdataConverterService, MCResultFilter } from '../../../../../mckit/filter/src/public-api';
import { MCOdataTableComponent } from '../../../../../mckit/odata/src/public-api';

const TAG_CLASSES = {
  info: 'bg-sky-100 text-sky-700 dark:bg-sky-500/16 dark:text-sky-300',
  success: 'bg-green-100 text-green-700 dark:bg-green-500/16 dark:text-green-300',
  warn: 'bg-orange-100 text-orange-700 dark:bg-orange-500/16 dark:text-orange-300',
  danger: 'bg-red-100 text-red-700 dark:bg-red-500/16 dark:text-red-300',
};

@Component({
  selector: 'app-test-table',
  standalone: true,
  imports: [
    CommonModule,
    MCTable,
    MCThTemplateDirective,
    MCTdTemplateDirective,
    MCPaginator,
    MCSpinnerComponent,
    MCFilterButton,
    MCToastComponent,
    MCTooltipDirective,
    MCConfirmDialogComponent,
  ],
  templateUrl: './test-table.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './test-table.component.scss',
})
export class TestTableComponent
  extends MCOdataTableComponent<Product>
  implements OnInit {
  override httpService = inject(TestTableService);
  private odataConverter = inject(MCFilterOdataConverterService);

  override tableKey = 'test-table-list';
  filterButton = viewChild<MCFilterButton>('McFilterButton');

  filterConfig = signal<MCConfigFilter>(new MCConfigFilter());

  override columns = [
    { field: 'id', title: 'ID', isShow: true, isSortable: true },
    { field: 'name', title: 'Name', isShow: true, isSortable: true },
    { field: 'price', title: 'Price', isShow: true, isSortable: true },
    { field: 'category', title: 'Category', isShow: true, isSortable: true },
    { field: 'stock', title: 'Stock', isShow: true, isSortable: true },
    { field: 'rating', title: 'Rating', isShow: true, isSortable: true },
    { field: 'createdAt', title: 'Created', isShow: true, isSortable: true },
    { field: 'actions', title: '', isShow: true },
  ];

  override searchFieldsKey: string[] = ['name', 'category', 'description'];

  override ngOnInit() {
    this.data.top = 10;
    this.data.orderBy = 'createdAt desc';
    this.loadFilterConfig();
    super.ngOnInit();
  }

  loadFilterConfig() {
    this.filterConfig.set({
      filters: [
        MCFilter.textQuickFilter({
          title: 'Game #',
          key: 'game_number',
          options: [
            { label: '1', value: '1' },
            { label: '2', value: '2' },
            { label: '3', value: '3' },
            { label: '4', value: '4' },
            { label: '5', value: '5' },
            { label: '6', value: '6' },
            { label: '7', value: '7' },
            { label: '8', value: '8' },
            { label: '9', value: '9' },
            { label: '10', value: '10' }
          ]
        }),
        MCFilter.selectQuickFilter({
          title: 'Status',
          key: 'status',
          options: [
            { label: 'In progress', value: 'In progress' },
            { label: 'Completed', value: 'Completed' },
            { label: 'Cancelled', value: 'Cancelled' },
          ],
          placeholder: 'Select a status'
        }),
        MCFilter.text({
          title: 'Name',
          key: 'name',
        }),
        MCFilter.multiselect({
          title: 'Category',
          key: 'category',
          options: [
            { label: 'Electronics', value: 'Electronics' },
            { label: 'Clothing', value: 'Clothing' },
            { label: 'Food', value: 'Food' },
          ],
        }),
        MCFilter.multiselect({
          title: 'Rating',
          key: 'rating',
          options: [
            { label: '4.5+ Stars', value: '4.5' },
            { label: '4.0+ Stars', value: '4.0' },
            { label: '3.5+ Stars', value: '3.5' },
          ],
        }),
        MCFilter.multiselectAutocomplete({
          title: 'Categories Search',
          key: 'category',
          placeholder: 'Search and select categories',
          filter: (query: string) => this.httpService.getCategories(query),
          maxSelectedLabels: 1,
        }),
      ]
    });
  }

  onFilter(filters: Array<MCResultFilter>) {
    let filterOdata = this.odataConverter.convert(filters);
    this.data.filters.cleanPostpend();
    this.data.filters.setPostpend(filterOdata);
    this.data.skip = 0;
    this.loadItems();
  }

  totalColumnsShow(): number {
    return this.columns.filter((column) => column.isShow).length + 2;
  }

  getCategoryClass(category: string): string {
    switch (category) {
      case 'Clothing':
        return TAG_CLASSES.success;
      case 'Food':
        return TAG_CLASSES.warn;
      default:
        return TAG_CLASSES.info;
    }
  }

  getStockClass(stock: number): string {
    if (stock > 100) return TAG_CLASSES.success;
    if (stock > 50) return TAG_CLASSES.warn;
    return TAG_CLASSES.danger;
  }

  /** What the page shows, as in "Showing 1 to 10 of 30 entries". */
  pageReport(): string {
    const total = this.items?.total ?? 0;
    const skip = this.data.skip ?? 0;
    const first = total > 0 ? skip + 1 : 0;
    const last = Math.min(skip + (this.data.top ?? 10), total);
    return `Showing ${first} to ${last} of ${total} entries`;
  }
}
