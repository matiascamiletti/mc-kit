/** If both values have the same content, like two copies of the same object. */
export function deepEquals(a: unknown, b: unknown, visited = new WeakMap<object, object>()): boolean {
  if (Object.is(a, b)) return true;
  if (!isObject(a) || !isObject(b) || Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  // An object may contain itself.
  if (visited.get(a) === b) return true;
  visited.set(a, b);
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length
    && keys.every(key => Object.hasOwn(b, key) && deepEquals(a[key], b[key], visited));
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
