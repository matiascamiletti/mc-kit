import { MCColumn } from '@mckit/core';
import { isSelected, nearestMarked, selectionLabel, selectRange, toggleColumn } from './columns-selection';

const column = (title: string): MCColumn => ({ field: title.toLowerCase(), title });
const [id, name, email, status, role] = ['ID', 'Name', 'Email', 'Status', 'Role'].map(column);
const columns = [id, name, email, status, role];

describe('columns selection', () => {
  it('should treat copies of a column as the same one', () => {
    expect(isSelected([id, name], { ...name })).toBeTrue();
    expect(isSelected([id, name], { ...name, title: 'Nombre' })).toBeFalse();
  });

  it('should add columns at the end and take them out', () => {
    const selected = [name];
    expect(toggleColumn(selected, id)).toEqual([name, id]);
    expect(toggleColumn([name, id], { ...name })).toEqual([id]);
    expect(selected).toEqual([name]);
  });

  it('should add the columns of a range, in both directions, without repeating any', () => {
    expect(selectRange(columns, [status, id], 1, 3)).toEqual([status, id, name, email]);
    expect(selectRange(columns, [], 2, 1)).toEqual([name, email]);
  });

  it('should find the closest marked option', () => {
    const marked = [true, false, false, true, false];
    expect([1, 2, 3, 4].map(index => nearestMarked(marked, index))).toEqual([0, 3, 3, 3]);
    expect(nearestMarked([false, false, false], 2)).toBe(2);
  });

  it('should name up to three columns, in the order they were selected, and count them from then on', () => {
    expect(selectionLabel([], 'Columns')).toBe('Columns');
    expect(selectionLabel([name, id, email], 'Columns')).toBe('Name, ID, Email');
    expect(selectionLabel([name, id, email, role], 'Columns')).toBe('4 items selected');
  });
});
