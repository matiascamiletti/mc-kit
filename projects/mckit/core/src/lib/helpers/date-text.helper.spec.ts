import { CalendarDate } from './calendar-date.helper';
import { DateText } from './date-text.helper';

describe('DateText', () => {
  const date: CalendarDate = { year: 2026, month: 3, day: 5 };
  const text = (format: string, locale = 'en-US') => new DateText(format, locale);

  // What PrimeNG 22 gives for March 5, 2026.
  const formats: [string, string][] = [
    ['dd/mm/yy', '05/03/2026'], ['d/m/y', '5/3/26'], ['yy-mm-dd', '2026-03-05'], ['mm.dd.yy', '03.05.2026'], ['ddmmyy', '05032026'],
    ['D, d M yy', 'Thu, 5 Mar 2026'], ['DD, d MM yy', 'Thursday, 5 March 2026'], ['o/yy', '64/2026'], ['oo-y', '064-26'],
    ["d 'de' MM 'de' yy", '5 de March de 2026'], ["'day' d ''mm'' yy", "day 5 '03' 2026"], ["d 'o''clock' mm yy", "5 o'clock 03 2026"],
    ['@', String(new Date(2026, 2, 5).getTime())],
  ];

  formats.forEach(([format, expected]) => {
    it(`should write and read ${format}`, () => {
      expect(text(format).format(date)).toBe(expected);
      expect(text(format).parse(expected)).toEqual(date);
    });
  });

  it('should write and read the ticks', () => {
    expect(text('!').parse(text('!').format(date))).toEqual(date);
  });

  it('should read the numbers without zeros, and the names in any case', () => {
    expect(text('dd/mm/yy').parse('5/3/2026')).toEqual(date);
    expect(text('DD, d MM yy').parse('thursday, 5 MARCH 2026')).toEqual(date);
    expect(text('dd/mm/yy').parse('05/03/2026 ')).toEqual(date);
  });

  it('should not read what is not a day with the format', () => {
    ['', '5', '05/03', '05/03/26', '05-03-2026', '31/02/2026', '05/13/2026', '00/03/2026', '05/03/20261', 'x05/03/2026'].forEach(value =>
      expect(text('dd/mm/yy').parse(value)).withContext(value).toBeUndefined());
    expect(text('mm/yy').parse('03/2026')).withContext('without the day').toBeUndefined();
    expect(text('o/yy').parse('366/2026')).toBeUndefined();
  });

  it('should find the century of a year with two digits, and the year of a format without it', () => {
    const year = new Date().getFullYear();
    const short = (value: number) => String(value % 100).padStart(2, '0');
    expect(text('d/m/y').parse(`1/1/${short(year + 10)}`)?.year).toBe(year + 10);
    expect(text('d/m/y').parse(`1/1/${short(year + 11)}`)?.year).toBe(year + 11 - 100);
    expect(text('d/m').parse('1/1')?.year).toBe(year);
  });

  it('should have the names of other languages', () => {
    expect(text('DD d MM yy', 'es').format(date)).toBe('jueves 5 marzo 2026');
    expect(text('DD d MM yy', 'es').parse('Jueves 5 Marzo 2026')).toEqual(date);
  });
});
