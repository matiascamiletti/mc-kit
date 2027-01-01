let lastId = 0;

/** Ids only have to be unique within the page, to link elements through `aria-*` attributes. */
export function uniqueId(prefix: string): string {
  lastId += 1;
  return `${prefix}-${lastId}`;
}
