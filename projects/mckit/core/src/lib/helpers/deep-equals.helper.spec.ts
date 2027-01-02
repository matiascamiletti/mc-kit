import { deepEquals } from './deep-equals.helper';

describe('deepEquals', () => {
  it('should compare the content of the objects', () => {
    expect(deepEquals({ id: 1, tags: ['a', { b: 2 }] }, { id: 1, tags: ['a', { b: 2 }] })).toBeTrue();
    expect(deepEquals({ id: 1, tags: ['a', { b: 2 }] }, { id: 1, tags: ['a', { b: 3 }] })).toBeFalse();
    expect(deepEquals({ id: 1 }, { id: 1, name: undefined })).toBeFalse();
    expect(deepEquals([], {})).toBeFalse();
    expect(deepEquals(new Date(5), new Date(5))).toBeTrue();
    expect(deepEquals(new Date(5), new Date(6))).toBeFalse();
  });

  it('should not mix values of different types', () => {
    expect([deepEquals(1, '1'), deepEquals(null, undefined), deepEquals(0, null), deepEquals({}, null)]).toEqual([false, false, false, false]);
    expect(deepEquals(NaN, NaN)).toBeTrue();
  });

  it('should compare objects that contain themselves', () => {
    const create = (id: number) => {
      const node: Record<string, unknown> = { id };
      node['self'] = node;
      return node;
    };
    expect(deepEquals(create(1), create(1))).toBeTrue();
    expect(deepEquals(create(1), create(2))).toBeFalse();
  });
});
