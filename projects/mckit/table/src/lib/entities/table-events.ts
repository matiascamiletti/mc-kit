/** Emitted by `onPage`: index of the first record and page size requested by the user. */
export interface MCTablePageEvent {
  first: number;
  rows: number;
}

/** Emitted by `onSort`: `order` is `1` for ascending and `-1` for descending. */
export interface MCTableSortEvent {
  field: string;
  order: number;
}

/** Emitted by `onRowSelect`. `data` is an array when a range of rows is selected at once. */
export interface MCTableRowSelectEvent<T = any> {
  originalEvent?: Event;
  data?: T | T[];
  type?: string;
  index?: number;
}

/** Emitted by `onRowUnselect`. */
export interface MCTableRowUnselectEvent<T = any> extends MCTableRowSelectEvent<T> {}

export type MCTableSelectionMode = 'single' | 'multiple';
