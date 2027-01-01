import { MCColumn } from '@mckit/core';
import { deepEquals } from '../deep-equals';

type Columns = readonly MCColumn[];

/** From this number of columns on, the field counts them instead of naming them. */
const MAX_TITLES = 3;

/** Columns are compared by their content, because the selected ones may be copies, like those that were stored. */
export function isSelected(selected: Columns, column: MCColumn): boolean {
  return selected.some(item => deepEquals(item, column));
}

export function toggleColumn(selected: Columns, column: MCColumn): MCColumn[] {
  return isSelected(selected, column)
    ? selected.filter(item => !deepEquals(item, column))
    : [...selected, column];
}

/** Adds to the selection the columns between two positions, including both. */
export function selectRange(columns: Columns, selected: Columns, from: number, to: number): MCColumn[] {
  const range = columns.slice(Math.min(from, to), Math.max(from, to) + 1);
  return [...selected, ...range.filter(column => !isSelected(selected, column))];
}

/** Position of the marked option that is closest to `index`, which is `index` itself when there is none. */
export function nearestMarked(marked: readonly boolean[], index: number): number {
  const positions = marked.flatMap((isMarked, position) => isMarked ? [position] : []);
  const distance = (position: number) => Math.abs(position - index);
  return positions.reduce((nearest, position) => distance(position) < distance(nearest) ? position : nearest, positions[0] ?? index);
}

export function selectionLabel(selected: Columns, placeholder: string): string {
  if (selected.length === 0) return placeholder;
  return selected.length > MAX_TITLES
    ? `${selected.length} items selected`
    : selected.map(({ title }) => title).join(', ');
}
