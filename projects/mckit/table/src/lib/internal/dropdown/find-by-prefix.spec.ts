import { findByPrefix } from './find-by-prefix';

describe('findByPrefix', () => {
  const labels = ['Name', 'Status', 'Created at', 'Company', 'City'];

  it('should find the first label that starts with the text, whatever its case is', () => {
    expect(findByPrefix(labels, 'c')).toBe(2);
    expect(findByPrefix(labels, 'CO')).toBe(3);
    expect(findByPrefix(labels, 'at')).toBe(-1);
  });

  it('should look from the given position, and go back to the beginning when there is nothing else', () => {
    expect(findByPrefix(labels, 'c', 3)).toBe(3);
    expect(findByPrefix(labels, 'c', 4)).toBe(4);
    expect(findByPrefix(labels, 'n', 3)).toBe(0);
  });
});
