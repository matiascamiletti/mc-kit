/** A color by its hue, from 0 to 360, and its saturation and brightness, from 0 to 100. */
export interface HsbColor {
  readonly hue: number;
  readonly saturation: number;
  readonly brightness: number;
}

const BLACK: HsbColor = { hue: 0, saturation: 0, brightness: 0 };

/** Reads `#rrggbb` or `#rgb`, in upper or lower case and also without the `#`. What is not a color is black. */
export function hexToHsb(value: unknown): HsbColor {
  const digits = typeof value === 'string' ? /^#?([\da-f]{6}|[\da-f]{3})$/i.exec(value.trim())?.[1] : undefined;
  if (!digits) return BLACK;
  const pairs = digits.length === 3 ? Array.from(digits, digit => digit + digit) : digits.match(/../g)!;
  const [red, green, blue] = pairs.map(pair => parseInt(pair, 16));
  const max = Math.max(red, green, blue);
  const range = max - Math.min(red, green, blue);
  return {
    hue: hueOf(red, green, blue, max, range),
    saturation: max ? range / max * 100 : 0,
    brightness: max / 255 * 100,
  };
}

/** Always as `#rrggbb`, in lower case. */
export function hsbToHex({ hue, saturation, brightness }: HsbColor): string {
  const channel = (offset: number) => {
    const sector = (offset + hue / 60) % 6;
    const amount = Math.max(0, Math.min(sector, 4 - sector, 1));
    return Math.round(brightness / 100 * (1 - saturation / 100 * amount) * 255).toString(16).padStart(2, '0');
  };
  return `#${channel(5)}${channel(3)}${channel(1)}`;
}

function hueOf(red: number, green: number, blue: number, max: number, range: number): number {
  if (!range) return 0;
  if (max === red) return ((green - blue) / range * 60 + 360) % 360;
  return max === green ? (blue - red) / range * 60 + 120 : (red - green) / range * 60 + 240;
}
