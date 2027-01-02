/** A day of the calendar, without a time or a time zone, so it never turns into the day before or after. */
export interface CalendarDate {
  readonly year: number;
  /** From 1 to 12. */
  readonly month: number;
  readonly day: number;
}

const DAY_MS = 86_400_000;

/** Today, where the user is. */
export function today(): CalendarDate {
  return fromLocalDate(new Date());
}

/** The day that a date is where the user is. */
export function fromLocalDate(date: Date): CalendarDate {
  return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
}

/** The date at midnight in UTC, where all the days have 24 hours. What is over the edges of a month goes on in the next one. */
export function toUtcDate({ year, month, day }: CalendarDate): Date {
  const date = new Date(0);
  // Unlike `Date.UTC`, it does not take the year 50 as 1950.
  date.setUTCFullYear(year, month - 1, day);
  return date;
}

export function isSameDay(a: CalendarDate, b: CalendarDate): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

/** If the day exists: February 30 does not. */
export function isRealDay(date: CalendarDate): boolean {
  return isSameDay(fromUtcDate(toUtcDate(date)), date);
}

export function addDays(date: CalendarDate, days: number): CalendarDate {
  return fromUtcDate(toUtcDate({ ...date, day: date.day + days }));
}

/** The same day of another month, or its last one when it is shorter. */
export function addMonths({ year, month, day }: CalendarDate, months: number): CalendarDate {
  const first = fromUtcDate(toUtcDate({ year, month: month + months, day: 1 }));
  return { ...first, day: Math.min(day, daysInMonth(first)) };
}

export function daysInMonth({ year, month }: Pick<CalendarDate, 'year' | 'month'>): number {
  return toUtcDate({ year, month: month + 1, day: 0 }).getUTCDate();
}

/** From 1, for January 1. */
export function dayOfYear(date: CalendarDate): number {
  return (toUtcDate(date).getTime() - toUtcDate({ ...date, month: 1, day: 0 }).getTime()) / DAY_MS;
}

/** The weeks of a month, whole: the first one and the last one can have days of other months. The week starts on Sunday with 0. */
export function weeksOfMonth({ year, month }: Pick<CalendarDate, 'year' | 'month'>, firstDayOfWeek: number): CalendarDate[][] {
  const first = { year, month, day: 1 };
  const before = (toUtcDate(first).getUTCDay() - firstDayOfWeek + 7) % 7;
  const weeks = Math.ceil((before + daysInMonth(first)) / 7);
  return Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_, index) => addDays(first, week * 7 + index - before)));
}

function fromUtcDate(date: Date): CalendarDate {
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}
