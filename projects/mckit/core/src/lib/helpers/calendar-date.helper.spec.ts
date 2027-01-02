import { addDays, addMonths, dayOfYear, daysInMonth, isRealDay, weeksOfMonth } from './calendar-date.helper';

describe('calendar-date.helper', () => {
  const day = (text: string) => {
    const [year, month, date] = text.split('-').map(Number);
    return { year, month, day: date };
  };

  it('should go over the edges of the months and of the years', () => {
    expect(addDays(day('2026-12-31'), 1)).toEqual(day('2027-01-01'));
    expect(addDays(day('2024-03-01'), -1)).toEqual(day('2024-02-29'));
    expect(addMonths(day('2026-01-15'), -1)).toEqual(day('2025-12-15'));
  });

  it('should stay in the last day of a shorter month', () => {
    expect(addMonths(day('2026-03-31'), -1)).toEqual(day('2026-02-28'));
    expect(addMonths(day('2024-02-29'), 12)).toEqual(day('2025-02-28'));
  });

  it('should know which days exist', () => {
    expect(isRealDay(day('2024-02-29'))).toBeTrue();
    expect(isRealDay(day('2026-02-29'))).toBeFalse();
    expect(isRealDay(day('2026-13-01'))).toBeFalse();
    expect(daysInMonth({ year: 2026, month: 12 })).toBe(31);
    expect(dayOfYear(day('2024-12-31'))).toBe(366);
  });

  it('should fill the weeks of a month with the days of the other ones', () => {
    const march = weeksOfMonth({ year: 2026, month: 3 }, 0);
    expect(march.length).toBe(5);
    expect([march[0][0], march[4][6]]).toEqual([day('2026-03-01'), day('2026-04-04')]);

    const fromMonday = weeksOfMonth({ year: 2026, month: 3 }, 1);
    expect(fromMonday.length).toBe(6);
    expect([fromMonday[0][0], fromMonday[5][6]]).toEqual([day('2026-02-23'), day('2026-04-05')]);
  });
});
