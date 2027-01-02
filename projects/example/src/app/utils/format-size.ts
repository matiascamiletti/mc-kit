const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];

/** Bytes in the largest unit that fits, like "2.4 MB". */
export function formatSize(bytes: number): string {
  let value = bytes;
  let unit = 0;
  // From 1023.95 on, it would be rounded to 1024.
  while (value >= 1023.95 && unit < UNITS.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${Number(value.toFixed(1))} ${UNITS[unit]}`;
}
