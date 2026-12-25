const PAGE_LINK_COUNT = 5;

export function pageCount(total: number, rows: number): number {
  return Math.ceil(total / rows);
}

export function pageIndex(first: number, rows: number): number {
  return Math.floor(first / rows);
}

/** Page numbers (1-based) to print, keeping the current page centered whenever possible. */
export function pageLinks(page: number, pages: number): number[] {
  const visible = Math.min(PAGE_LINK_COUNT, pages);
  const centered = Math.max(0, Math.ceil(page - visible / 2));
  const end = Math.min(pages - 1, centered + visible - 1);
  const start = Math.max(0, centered - (PAGE_LINK_COUNT - (end - centered + 1)));
  return Array.from({ length: Math.max(0, end - start + 1) || 0 }, (_, i) => start + i + 1);
}
