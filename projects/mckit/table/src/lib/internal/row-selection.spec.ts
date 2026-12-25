import { EMPTY_SELECTION, isRowSelected, selectAllRows, selectRowRange, toggleRow } from './row-selection';

describe('row selection', () => {
  const rows = [1, 2, 3, 4, 5].map(id => ({ id }));

  it('should match rows by content', () => {
    expect(isRowSelected([{ id: 1 }], { id: 1 })).toBeTrue();
    expect(isRowSelected([{ id: 1 }], { id: 2 })).toBeFalse();
    expect(isRowSelected([undefined], undefined)).toBeFalse();
  });

  it('should replace the selection in single mode', () => {
    const first = toggleRow(EMPTY_SELECTION, 'single', rows[0], 0);
    const second = toggleRow(first.state, 'single', rows[1], 1);
    expect(second.state).toEqual({ selection: [rows[1]], anchorIndex: 1, rangeIndex: 1 });
    expect(second.events).toEqual([{ kind: 'select', data: rows[1], index: 1 }]);
    const cleared = toggleRow(second.state, 'single', rows[1], 1);
    expect(cleared.state.selection).toEqual([]);
    expect(cleared.events).toEqual([{ kind: 'unselect', data: rows[1], index: 1 }]);
  });

  it('should accumulate rows in multiple mode without mutating the previous state', () => {
    const first = toggleRow(EMPTY_SELECTION, 'multiple', rows[0], 0);
    const second = toggleRow(first.state, 'multiple', rows[2], 2);
    expect(first.state.selection).toEqual([rows[0]]);
    expect(second.state.selection).toEqual([rows[0], rows[2]]);
    expect(toggleRow(second.state, 'multiple', rows[0], 0).state.selection).toEqual([rows[2]]);
  });

  it('should replace the previous range in both directions', () => {
    const anchor = toggleRow(EMPTY_SELECTION, 'multiple', rows[2], 2).state;
    const down = selectRowRange(anchor, rows, 4, 0);
    expect(down.state.selection).toEqual([rows[2], rows[3], rows[4]]);
    expect(down.events).toEqual([
      { kind: 'unselect', data: rows[2] },
      { kind: 'select', data: [rows[2], rows[3], rows[4]] },
    ]);
    const up = selectRowRange(down.state, rows, 1, 0);
    expect(up.state.selection).toEqual([rows[1], rows[2]]);
    expect(up.events.filter(e => e.kind === 'unselect').map(e => e.data)).toEqual([rows[2], rows[3], rows[4]]);
  });

  it('should translate absolute indexes to the current page', () => {
    const anchor = toggleRow(EMPTY_SELECTION, 'multiple', rows[0], 10).state;
    const range = selectRowRange(anchor, rows, 12, 10);
    expect(range.state.selection).toEqual([rows[0], rows[1], rows[2]]);
    expect(range.events[0]).toEqual({ kind: 'unselect', data: rows[0] });
  });

  it('should ignore rows that no longer exist', () => {
    const state = { selection: [], anchorIndex: 0, rangeIndex: null };
    expect(selectRowRange(state, rows.slice(0, 2), 4, 0).state.selection).toEqual(rows.slice(0, 2));
  });

  it('should select the whole page keeping the anchor', () => {
    const state = toggleRow(EMPTY_SELECTION, 'multiple', rows[1], 1).state;
    expect(selectAllRows(state, rows)).toEqual({
      state: { selection: rows, anchorIndex: 1, rangeIndex: 1 },
      events: [{ kind: 'select', data: [] }],
    });
  });
});
