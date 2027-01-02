import { NumberText } from './number-text.helper';

describe('NumberText', () => {
  const format = (number: NumberText, value: number) => number.format(number.draftOf(value)).replace(/\s/g, ' ');

  it('should use the format of each currency and language, and read it back', () => {
    const cases: [string, string | undefined, string][] = [
      ['en-US', 'USD', '-$1,234.50'],
      ['de-DE', 'EUR', '-1.234,50 €'],
      ['da-DK', 'DKK', '-1.234,50 kr.'],
      ['sv-SE', 'SEK', '−1 234,50 kr'],
      ['en-US', undefined, '-1,234.5'],
    ];

    cases.forEach(([locale, currency, shown]) => {
      const number = new NumberText({ locale, currency });
      expect(format(number, -1234.5)).toBe(shown);
      expect(number.valueOf(number.clean(number.format('-1234.5')))).toBe(-1234.5);
    });
  });

  it('should put the cursor in the same place of the number, whatever is around it', () => {
    const number = new NumberText({ locale: 'de-DE', currency: 'EUR' });
    const shown = number.format('1234.50');

    // 1.234,50 €
    expect([0, 1, 2, 4, 5, 7].map(cursor => number.toShownCursor(shown, { text: '1234.50', cursor }))).toEqual([0, 1, 3, 5, 6, 8]);
    expect([0, 1, 2, 3, 5, 6, 8, 10].map(cursor => number.toDraftCursor(shown, cursor))).toEqual([0, 1, 1, 2, 4, 5, 7, 7]);
  });

  it('should have the decimals of the currency, or the ones that it is asked for', () => {
    expect(format(new NumberText({ locale: 'en-US', currency: 'JPY' }), 5.4)).toBe('¥5');
    expect(format(new NumberText({ locale: 'en-US', currency: 'USD', maxFractionDigits: 0 }), 5.4)).toBe('$5');
    expect(format(new NumberText({ locale: 'en-US', currency: 'USD', maxFractionDigits: 9 }), 5.123456789)).toBe('$5.123456789');
  });

  it('should not write a point when there are no decimals', () => {
    const number = new NumberText({ locale: 'en-US', currency: 'JPY' });
    expect(number.insert('5', { start: 1, end: 1 }, '.')).toBeUndefined();
  });

  it('should write and delete a point that has nothing after it', () => {
    const number = new NumberText({ locale: 'en-US' });
    const draft = number.insert('5', { start: 1, end: 1 }, '.')!;

    expect(number.format(draft.text)).toBe('5.');
    expect(number.valueOf(draft.text)).toBe(5);
    expect(number.delete(draft.text, { start: 2, end: 2 }, 'backward')).toEqual({ text: '5', cursor: 1 });
  });
});
