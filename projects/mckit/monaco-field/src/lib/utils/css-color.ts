const HEX_COLOR = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RGB_COLOR = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i;
const MAX_CHANNEL = 255;

const channelToHex = (channel: number): string =>
  Math.round(Math.min(Math.max(channel, 0), MAX_CHANNEL)).toString(16).padStart(2, '0');

const alphaToHex = (alpha: string | undefined): string => {
  if (alpha === undefined) {
    return '';
  }

  const ratio = alpha.endsWith('%') ? parseFloat(alpha) / 100 : parseFloat(alpha);
  return ratio >= 1 ? '' : channelToHex(ratio * MAX_CHANNEL);
};

/**
 * Converts a CSS color into the hex notation Monaco themes require.
 * Returns undefined when the value is not a hex or rgb()/rgba() color.
 */
export function toHexColor(cssColor: string): string | undefined {
  const color = cssColor.trim();
  if (HEX_COLOR.test(color)) {
    return color;
  }

  const match = RGB_COLOR.exec(color);
  if (!match) {
    return undefined;
  }

  const [, red, green, blue, alpha] = match;
  return `#${channelToHex(parseFloat(red))}${channelToHex(parseFloat(green))}${channelToHex(parseFloat(blue))}${alphaToHex(alpha)}`;
}

/**
 * Resolves a CSS custom property holding a color to a hex value.
 * Theme tokens may be CSS functions such as light-dark(), so the variable is
 * applied to a probe element and the browser computes the final color.
 * When the property is not defined, `fallback` is used instead: any CSS color, which may have other properties in it.
 */
export function resolveCssVariableColor(variable: string, doc: Document, fallback?: string): string | undefined {
  const view = doc.defaultView;
  if (!view || (!fallback && !view.getComputedStyle(doc.documentElement).getPropertyValue(variable).trim())) {
    return undefined;
  }

  const probe = doc.createElement('span');
  probe.style.display = 'none';
  probe.style.color = fallback ? `var(${variable}, ${fallback})` : `var(${variable})`;
  doc.body.appendChild(probe);
  try {
    return toHexColor(view.getComputedStyle(probe).color);
  } finally {
    probe.remove();
  }
}
