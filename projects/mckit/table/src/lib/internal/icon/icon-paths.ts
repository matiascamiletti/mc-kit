/** Stroke paths, drawn on a 20x20 grid. */
export const ICON_PATHS = {
  'angle-left': 'M11.75 6.5 8.25 10l3.5 3.5',
  'angle-right': 'M8.25 6.5 11.75 10l-3.5 3.5',
  'angle-double-left': 'M9 6.5 5.5 10 9 13.5M14.5 6.5 11 10l3.5 3.5',
  'angle-double-right': 'M5.5 6.5 9 10l-3.5 3.5M11 6.5l3.5 3.5-3.5 3.5',
  'check': 'M2 10.5l5 5 11-11',
  'chevron-down': 'M5 7.5l5 5 5-5',
  'sort-alt': 'M6 17V3M3.5 5.5 6 3l2.5 2.5M14 3v14M11.5 14.5 14 17l2.5-2.5',
  'sort-amount-up-alt': 'M6 17V3M3.5 5.5 6 3l2.5 2.5M10.5 8h.5M10.5 11H13M10.5 14H15M10.5 17H17',
  'sort-amount-down': 'M6 3v14M3.5 14.5 6 17l2.5-2.5M10.5 3H17M10.5 6H15M10.5 9H13M10.5 12h.5',
} as const;

export type IconName = keyof typeof ICON_PATHS;
