import { CalendarDate, dayOfYear, fromLocalDate, isRealDay, addDays, today, toUtcDate } from './calendar-date.helper';

/** Ticks of 100 ns from the year 1 to 1970. */
const TICKS_TO_1970 = 621_355_968_000_000_000;
/** A year with two digits is of this century until this many years from now. */
const SHORT_YEAR_CUTOFF = 10;

const CODES = /''|'((?:[^']|'')*)(?:'|$)|dd?|oo?|DD?|mm?|MM?|yy?|[@!]|./gs;

interface FormatPart {
  /** What to write as it is. */
  readonly literal?: string;
  readonly code?: string;
}

interface DateFields {
  year?: number;
  month?: number;
  day?: number;
  dayOfYear?: number;
}

/**
 * Turns a day into a text, and back, with the format codes of PrimeNG and jQuery UI:
 *
 * - `d`, `dd`: day, without and with a zero in front. `o`, `oo`: day of the year. `D`, `DD`: name of the day, short and long.
 * - `m`, `mm`: month. `M`, `MM`: name of the month, short and long.
 * - `y`: year with two digits. `yy`: year with four digits.
 * - `@`: milliseconds from 1970. `!`: ticks from the year 1.
 * - `'text'`: a text as it is. `''`: a quote.
 */
export class DateText {
  readonly monthNames: readonly string[];
  readonly shortMonthNames: readonly string[];
  /** They start on Sunday. */
  readonly dayNames: readonly string[];
  readonly shortDayNames: readonly string[];

  private readonly parts: readonly FormatPart[];

  constructor(format: string, locale: string) {
    this.parts = Array.from(format.matchAll(CODES), ([text, quoted]) => {
      if (text === "''") return { literal: "'" };
      if (quoted !== undefined) return { literal: quoted.replaceAll("''", "'") };
      return /^[doDmMy@!]/.test(text) ? { code: text } : { literal: text };
    });
    const names = (count: number, options: Intl.DateTimeFormatOptions) => {
      const formatter = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
      // January 1, 2023 was a Sunday.
      return Array.from({ length: count }, (_, index) =>
        formatter.format(toUtcDate({ year: 2023, month: options.month ? index + 1 : 1, day: options.month ? 1 : index + 1 })));
    };
    this.monthNames = names(12, { month: 'long' });
    this.shortMonthNames = names(12, { month: 'short' });
    this.dayNames = names(7, { weekday: 'long' });
    this.shortDayNames = names(7, { weekday: 'short' });
  }

  format(date: CalendarDate): string {
    return this.parts.map(({ literal, code }) => literal ?? this.formatCode(code!, date)).join('');
  }

  /** Without a result, the text is not a day with this format. */
  parse(text: string): CalendarDate | undefined {
    const fields: DateFields = {};
    let rest = text;
    for (const { literal, code } of this.parts) {
      const length = literal === undefined ? this.readCode(code!, rest, fields) : rest.startsWith(literal) ? literal.length : undefined;
      if (length === undefined) return undefined;
      rest = rest.slice(length);
    }
    // What goes after a space is not part of the date.
    return /^(\s|$)/.test(rest) ? toDate(fields) : undefined;
  }

  private formatCode(code: string, date: CalendarDate): string {
    const { year, month, day } = date;
    const weekday = toUtcDate(date).getUTCDay();
    switch (code) {
      case 'd':
      case 'dd':
        return String(day).padStart(code.length, '0');
      case 'o':
        return String(dayOfYear(date));
      case 'oo':
        return String(dayOfYear(date)).padStart(3, '0');
      case 'D':
        return this.shortDayNames[weekday];
      case 'DD':
        return this.dayNames[weekday];
      case 'm':
      case 'mm':
        return String(month).padStart(code.length, '0');
      case 'M':
        return this.shortMonthNames[month - 1];
      case 'MM':
        return this.monthNames[month - 1];
      case 'y':
        return String(year % 100).padStart(2, '0');
      case 'yy':
        return String(year);
      case '@':
        return String(localTime(date));
      default:
        return String(localTime(date) * 10_000 + TICKS_TO_1970);
    }
  }

  /** Reads what the code says from the start of the text. Returns how long it is, or nothing when it is not there. */
  private readCode(code: string, text: string, fields: DateFields): number | undefined {
    const readNumber = (min: number, max: number) => new RegExp(`^\\d{${min},${max}}`).exec(text)?.[0];
    const readName = (names: readonly string[]) => findName(names, text);
    let found: string | undefined;
    switch (code) {
      case 'd':
      case 'dd':
        found = readNumber(1, 2);
        fields.day = Number(found);
        break;
      case 'o':
      case 'oo':
        found = readNumber(1, 3);
        fields.dayOfYear = Number(found);
        break;
      case 'D':
      case 'DD':
        // The day says it all: the name can be wrong.
        found = readName(code === 'D' ? this.shortDayNames : this.dayNames);
        break;
      case 'm':
      case 'mm':
        found = readNumber(1, 2);
        fields.month = Number(found);
        break;
      case 'M':
      case 'MM': {
        const names = code === 'M' ? this.shortMonthNames : this.monthNames;
        found = readName(names);
        fields.month = names.indexOf(found ?? '') + 1;
        break;
      }
      case 'y':
        found = readNumber(2, 2);
        fields.year = Number(found);
        break;
      case 'yy':
        found = readNumber(4, 4);
        fields.year = Number(found);
        break;
      case '@':
        found = readNumber(1, 14);
        Object.assign(fields, fromLocalDate(new Date(Number(found))));
        break;
      default:
        found = readNumber(1, 20);
        Object.assign(fields, fromLocalDate(new Date((Number(found) - TICKS_TO_1970) / 10_000)));
    }
    return found?.length;
  }
}

/** The name that the text starts with. If it is also the start of another one, the longest wins. */
function findName(names: readonly string[], text: string): string | undefined {
  const start = (name: string) => text.slice(0, name.length).toLocaleLowerCase() === name.toLocaleLowerCase();
  return names.filter(start).sort((a, b) => b.length - a.length)[0];
}

/** The start of the day where the user is. */
function localTime({ year, month, day }: CalendarDate): number {
  const date = new Date(2000, 0, 1);
  date.setFullYear(year, month - 1, day);
  return date.getTime();
}

function toDate({ year: written, month, day, dayOfYear: ordinal }: DateFields): CalendarDate | undefined {
  const year = fullYear(written);
  if (ordinal !== undefined) {
    const date = addDays({ year, month: 1, day: 1 }, ordinal - 1);
    return date.year === year ? date : undefined;
  }
  if (month === undefined || day === undefined) return undefined;
  const date = { year, month, day };
  return isRealDay(date) ? date : undefined;
}

/** A format without a year is of this one. */
function fullYear(year: number | undefined): number {
  const current = today().year;
  if (year === undefined) return current;
  if (year >= 100) return year;
  const century = current - current % 100;
  return century + year - (year > current % 100 + SHORT_YEAR_CUTOFF ? 100 : 0);
}
