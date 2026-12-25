import { deepEquals } from './deep-equals';

describe('deepEquals', () => {
  it('should compare primitives and references', () => {
    const row = { id: 1 };
    expect(deepEquals(row, row)).toBeTrue();
    expect(deepEquals(NaN, NaN)).toBeTrue();
    expect(deepEquals(1, '1')).toBeFalse();
    expect(deepEquals(null, {})).toBeFalse();
    expect(deepEquals(undefined, null)).toBeFalse();
  });

  it('should compare nested objects, arrays, dates and regular expressions', () => {
    const make = (tag = 'a') => ({ id: 1, tags: [tag, { deep: true }], at: new Date(5), re: /x/g });
    expect(deepEquals(make(), make())).toBeTrue();
    expect(deepEquals(make(), make('b'))).toBeFalse();
    expect(deepEquals(new Date(1), new Date(2))).toBeFalse();
    expect(deepEquals(/a/, /b/)).toBeFalse();
    expect(deepEquals([1], { 0: 1 })).toBeFalse();
  });

  it('should detect missing keys', () => {
    expect(deepEquals({ a: undefined }, { b: undefined })).toBeFalse();
    expect(deepEquals({ a: 1 }, { a: 1, b: 2 })).toBeFalse();
  });

  it('should support circular references', () => {
    const circular = (id: number) => { const row: any = { id }; row.self = row; return row; };
    expect(deepEquals(circular(1), circular(1))).toBeTrue();
    expect(deepEquals(circular(1), circular(2))).toBeFalse();
  });
});
