import { MCColumn } from '@mckit/core';

/** Received by `columnsChange`: every selected column in `value` and, when it is only one, the picked one in `itemValue`. */
export interface MCColumnsChangeEvent {
  originalEvent: Event;
  value?: MCColumn[];
  itemValue?: MCColumn;
}
