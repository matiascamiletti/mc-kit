import { MCTableSelectionMode } from '../entities/table-events';
import { deepEquals } from './deep-equals';

export interface RowSelectionState {
  readonly selection: readonly any[];
  /** Row where a Shift range starts. */
  readonly anchorIndex: number | null;
  /** Row where the last Shift range ended. */
  readonly rangeIndex: number | null;
}

export interface RowSelectionEvent {
  readonly kind: 'select' | 'unselect';
  readonly data: any;
  readonly index?: number;
}

export interface RowSelectionChange {
  readonly state: RowSelectionState;
  readonly events: readonly RowSelectionEvent[];
}

export const EMPTY_SELECTION: RowSelectionState = { selection: [], anchorIndex: null, rangeIndex: null };

export function isRowSelected(selection: readonly any[], row: any): boolean {
  return !!row && selection.some(selected => deepEquals(selected, row));
}

/** Plain click (or Enter / Space): toggles a single row. */
export function toggleRow(state: RowSelectionState, mode: MCTableSelectionMode, row: any, index: number): RowSelectionChange {
  const selected = isRowSelected(state.selection, row);
  const others = mode === 'multiple' ? without(state.selection, row) : [];
  return {
    state: { selection: selected ? others : [...others, row], anchorIndex: index, rangeIndex: index },
    events: [{ kind: selected ? 'unselect' : 'select', data: row, index }],
  };
}

/**
 * Shift + click: drops the previous range and selects from the anchor up to `index`.
 * Indexes are absolute, while `rows` only holds the current page starting at `first`.
 */
export function selectRowRange(state: RowSelectionState, rows: readonly any[], index: number, first: number): RowSelectionChange {
  const anchor = state.anchorIndex ?? index;
  const previous = state.rangeIndex === null ? [] : sliceRange(rows, anchor - first, state.rangeIndex - first);
  const kept = previous.reduce<readonly any[]>((selection, row) => without(selection, row), state.selection);
  const added = sliceRange(rows, anchor - first, index - first).filter(row => !isRowSelected(kept, row));

  return {
    state: { selection: [...kept, ...added], anchorIndex: state.anchorIndex, rangeIndex: index },
    events: [
      ...previous.map(data => ({ kind: 'unselect', data }) as const),
      { kind: 'select', data: added },
    ],
  };
}

/** Selects the whole page. The event carries no rows, as applications already expect. */
export function selectAllRows(state: RowSelectionState, rows: readonly any[]): RowSelectionChange {
  return { state: { ...state, selection: [...rows] }, events: [{ kind: 'select', data: [] }] };
}

function without(selection: readonly any[], row: any): readonly any[] {
  const index = selection.findIndex(selected => deepEquals(selected, row));
  return selection.filter((_, i) => i !== index);
}

function sliceRange(rows: readonly any[], from: number, to: number): readonly any[] {
  return rows.slice(Math.max(0, Math.min(from, to)), Math.max(from, to) + 1);
}
