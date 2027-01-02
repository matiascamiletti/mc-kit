import { CommonModule } from '@angular/common';
import { Component, computed, contentChildren, input, output, TemplateRef, ChangeDetectionStrategy } from '@angular/core';
import { MCColumn, MCListResponse } from '@mckit/core';
import { MCThTemplateDirective } from '../../directives/th-template.directive';
import { MCTdTemplateDirective } from '../../directives/td-template.directive';
import { MCTablePageEvent, MCTableRowSelectEvent, MCTableRowUnselectEvent, MCTableSelectionMode } from '../../entities/table-events';
import { SelectableRow } from '../../internal/table-view/selectable-row.directive';
import { SortIcon } from '../../internal/table-view/sort-icon.component';
import { SortableColumn } from '../../internal/table-view/sortable-column.directive';
import { TableView } from '../../internal/table-view/table-view.component';

@Component({
  selector: 'mc-table',
  imports: [CommonModule, TableView, SortableColumn, SortIcon, SelectableRow],
  templateUrl: './table.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './table.component.scss'
})
export class MCTable {

  columns = input.required<Array<MCColumn>>();
  columnsPrinted = computed(() => this.columns().filter((column: MCColumn) => column.isShow == undefined || column.isShow));

  response = input<MCListResponse<any>>();
  items = computed(() => this.response()?.data ?? []);

  thTemplates = contentChildren(MCThTemplateDirective);
  tdTemplates = contentChildren(MCTdTemplateDirective);

  paginator = input<boolean>(true);
  /** Index of the first record of the page that is shown. The table remembers the page that the user chooses. */
  first = input<number>(0);
  /** Page size when the response has no `per_page`. */
  pageSize = input<number>();
  onPage = output<MCTablePageEvent>();

  onSort = output<any>();
  sortField = input<string>();
  sortOrder = input<number>(-1);

  selectionMode = input<MCTableSelectionMode | undefined | null>();
  onRowSelect = output<MCTableRowSelectEvent<any>>();
  onRowUnselect = output<MCTableRowUnselectEvent<any>>();
  onRowClick = output<any>();

  onSortChange(event: any) {
    this.onSort.emit(event);
  }

  customSort(event: any) { }

  onPageChange(event: MCTablePageEvent) {
    this.onPage.emit(event);
  }

  isThTemplate(field: string): boolean {
    return this.thTemplates().some(template => template.getFieldName() === field);
  }

  getThTemplate(field: string): TemplateRef<any> | null {
    return this.thTemplates().find(template => template.getFieldName() === field)?.template ?? null;
  }

  isTdTemplate(field: string): boolean {
    return this.tdTemplates().some(template => template.getFieldName() === field);
  }

  getTdTemplate(field: string): TemplateRef<any> | null {
    return this.tdTemplates().find(template => template.getFieldName() === field)?.template ?? null;
  }

  onRowSelectChange(event: MCTableRowSelectEvent<any>) {
    this.onRowSelect.emit(event);
  }

  onRowUnselectChange(event: MCTableRowUnselectEvent<any>) {
    this.onRowUnselect.emit(event);
  }

  onClickRow(row: any) {
    this.onRowClick.emit(row);
  }
}
