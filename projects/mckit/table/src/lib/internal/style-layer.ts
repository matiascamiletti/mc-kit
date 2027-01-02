/** Value of the `data-mc-table` attribute that turns on each variant of the stylesheet. */
export type TableStyleVariant = '' | 'layered';

const THEME_STYLE = 'style[data-primeng-style-id="semantic-variables"]';
const THEME_LAYER = /^\s*@layer\s+([^\s{;,]+)\s*\{/;
/** Layer of the layered variant as it is published: see `_variants.scss`. */
const TABLE_LAYER = /@layer\s+primeng(?=\s*\{)/g;
const TABLE_SCOPE = /(p-table|mc-paginator)\[data-mc-table/;

/**
 * Applications can ask PrimeNG to put its styles inside a CSS layer (`cssLayer`), and then rely on their own rules,
 * unlayered or in a later layer, winning over them. The table uses that same layer so those overrides keep working.
 */
export function followThemeLayer({ head }: Document): TableStyleVariant {
  const layer = THEME_LAYER.exec(head.querySelector(THEME_STYLE)?.textContent ?? '')?.[1];
  if (!layer) return '';
  Array.from(head.querySelectorAll('style')).forEach(style => moveTableStyles(style, layer));
  return 'layered';
}

/** The layer of the theme can have any name, so it is not known until the application is running. */
function moveTableStyles(style: HTMLStyleElement, layer: string): void {
  const css = style.textContent ?? '';
  if (!TABLE_SCOPE.test(css)) return;
  const moved = css.replace(TABLE_LAYER, () => `@layer ${layer}`);
  if (moved !== css) style.textContent = moved;
}
