interface NumberTextOptions {
  readonly locale: string;
  /** Code of the currency, like `USD`. Without it, it is just a number. */
  readonly currency?: string;
  readonly maxFractionDigits?: number;
}

/**
 * A number while it is written, without its format, and the place of the cursor in it. The text only has digits, a minus sign
 * and a point: `-1234.50`.
 */
export interface NumberDraft {
  readonly text: string;
  readonly cursor: number;
}

interface Selection {
  readonly start: number;
  readonly end: number;
}

/**
 * Turns a number into the text that a field shows (`-$1,234.50`), and back. It works with drafts: what is written or deleted
 * changes the draft, and the field shows it with its format.
 */
export class NumberText {
  private readonly options: Intl.NumberFormatOptions;
  private readonly plain: Intl.NumberFormat;
  private readonly minFractionDigits: number;
  private readonly maxFractionDigits: number;
  private readonly decimal: string;
  private readonly group: string;
  private readonly symbol: string;

  constructor(private readonly config: NumberTextOptions) {
    const { locale, currency, maxFractionDigits } = config;
    const style: Intl.NumberFormatOptions = { numberingSystem: 'latn', ...(currency && { style: 'currency', currency }) };
    const defaults = new Intl.NumberFormat(locale, style).resolvedOptions();
    this.maxFractionDigits = maxFractionDigits ?? defaults.maximumFractionDigits ?? 0;
    this.minFractionDigits = Math.min(defaults.minimumFractionDigits ?? 0, this.maxFractionDigits);
    this.options = { ...style, maximumFractionDigits: this.maxFractionDigits };
    this.plain = new Intl.NumberFormat('en-US', { useGrouping: false, maximumFractionDigits: this.maxFractionDigits });

    const parts = new Intl.NumberFormat(locale, { ...style, minimumFractionDigits: 1, maximumFractionDigits: 1 }).formatToParts(1234567.8);
    const valueOf = (type: string) => parts.find(part => part.type === type)?.value ?? '';
    this.decimal = valueOf('decimal');
    this.group = valueOf('group');
    this.symbol = valueOf('currency');
  }

  /** The draft of a number, or an empty one when there is no number. */
  draftOf(value: number | null): string {
    return value === null ? '' : this.clean(this.format(this.plain.format(value)));
  }

  /** The number of a draft: `null` when it is empty or only has the sign. */
  valueOf(draft: string): number | null {
    return /\d/.test(draft) ? Number(draft) || 0 : null;
  }

  /** What the field shows. The decimals that are already written stay, even if they are zeros. */
  format(draft: string): string {
    if (!/\d/.test(draft)) return draft;
    const [, decimals] = draft.split('.');
    const hasBarePoint = decimals === '' && !this.minFractionDigits;
    const minimumFractionDigits = Math.max(this.minFractionDigits, decimals?.length ?? 0, hasBarePoint ? 1 : 0);
    return new Intl.NumberFormat(this.config.locale, { ...this.options, minimumFractionDigits })
      .formatToParts(Number(draft))
      .map(({ type, value }) => hasBarePoint && type === 'fraction' ? '' : value)
      .join('');
  }

  /** Takes the format out of a text. The result can still not be a number. */
  clean(text: string): string {
    return text
      .replace(this.symbol, '')
      .replace(/[\s\p{Cf}]/gu, '')
      .replaceAll(this.group, '')
      .replace('−', '-')
      .replace(this.decimal, '.');
  }

  /** From a place in what the field shows to the same one in its draft. */
  toDraftCursor(shown: string, cursor: number): number {
    return this.marks(shown).filter(index => index < cursor).length;
  }

  /** The opposite. Before the first digit, it is after the symbol of the currency. */
  toShownCursor(shown: string, { text, cursor }: NumberDraft): number {
    const marks = this.marks(shown);
    const isBeforeTheDigits = cursor <= signOf(text).length;
    if (isBeforeTheDigits) return marks[cursor] ?? shown.length;
    return (marks[cursor - 1] ?? shown.length - 1) + 1;
  }

  /** Writes or pastes a text that is already clean. Without a result, it cannot go there. */
  insert(draft: string, selection: Selection, text: string): NumberDraft | undefined {
    const isCollapsed = selection.start === selection.end;
    // Nothing goes before the sign.
    const start = isCollapsed && !text.startsWith('-') ? Math.max(selection.start, signOf(draft).length) : selection.start;
    const end = Math.max(start, selection.end);
    const point = draft.indexOf('.');
    if (!text || (text === '.' && !this.maxFractionDigits)) return undefined;
    if (isCollapsed && text === '.' && start === point) return { text: draft, cursor: start + 1 };

    // The decimals are always there, so they are replaced: after `12.` in `12.00`, a 5 gives `12.50`.
    const isInDecimals = isCollapsed && point >= 0 && start > point;
    if (isInDecimals && start + text.length - point - 1 > this.maxFractionDigits) return undefined;
    return this.normalize(splice(draft, start, isInDecimals ? start + text.length : end, text), start + text.length);
  }

  /** Deletes what is selected, or the character next to the cursor. */
  delete(draft: string, { start, end }: Selection, direction: 'backward' | 'forward'): NumberDraft | undefined {
    if (start !== end) return this.normalizeDeleted(splice(draft, start, end), start);

    const index = direction === 'backward' ? start - 1 : start;
    const point = draft.indexOf('.');
    const after = direction === 'backward' ? index : index + 1;
    if (index < 0 || index >= draft.length) return undefined;
    // The point stays while there are decimals: the cursor goes over it.
    if (index === point && point < draft.length - 1) return { text: draft, cursor: after };

    const isLastOne = index === draft.length - 1;
    const isExtra = isLastOne && draft.length - point - 1 > this.minFractionDigits;
    if (point >= 0 && index > point && !isExtra) return { text: splice(draft, index, index + 1, '0'), cursor: after };
    return this.normalizeDeleted(splice(draft, index, index + 1), index);
  }

  /** Checks that a draft is a number, or the start of one, and takes out the zeros that it does not need. */
  normalize(text: string, cursor: number): NumberDraft | undefined {
    const match = /^(-?)(\d*)(\.\d*)?$/.exec(text);
    if (!match || !Number.isFinite(Number(text.replace(/^-?\.?$/, '0')))) return undefined;

    const [, sign, digits, decimals = ''] = match;
    const integer = digits.replace(/^0+(?=\d)/, '') || (decimals && '0');
    const draft = sign + integer + decimals;
    const isTooLong = decimals.length - 1 > this.maxFractionDigits;
    const result = isTooLong ? this.plain.format(Number(draft)) : draft;
    const moved = Math.max(sign.length, cursor + integer.length - digits.length);
    return { text: result, cursor: Math.min(result.length, moved) };
  }

  /** Without its digits before the point, a number that is zero is empty. */
  private normalizeDeleted(text: string, cursor: number): NumberDraft | undefined {
    return /^-?(\.0*)?$/.test(text) ? { text: '', cursor: 0 } : this.normalize(text, cursor);
  }

  /** Where the characters of the draft are in what the field shows. */
  private marks(shown: string): number[] {
    const text = shown.replace(this.symbol, symbol => ' '.repeat(symbol.length));
    return [...text].flatMap((character, index) => /[\d−-]/.test(character) || character === this.decimal ? [index] : []);
  }
}

function signOf(draft: string): string {
  return draft.startsWith('-') ? '-' : '';
}

function splice(text: string, start: number, end: number, inserted = ''): string {
  return text.slice(0, start) + inserted + text.slice(end);
}
