import { computed, Directive, effect, ElementRef, inject, input, numberAttribute, signal, untracked } from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { NumberDraft, NumberText } from '../helpers/number-text.helper';

/**
 * A number with format in an `<input type="text">`, for Angular forms: the field shows `$1,234.50`, and the value of its
 * control is `1234.5`, or `null` when it is empty. The format is there while it is written.
 */
@Directive({
  selector: 'input[mcInputNumber]',
  host: {
    inputmode: 'decimal',
    role: 'spinbutton',
    '[attr.aria-valuenow]': 'value()',
    '(input)': 'onInput($event)',
    '(compositionend)': 'readField()',
    '(keydown)': 'onKeyDown($event)',
    '(blur)': 'onBlur()',
  },
})
export class MCInputNumberDirective implements ControlValueAccessor {
  /** Code of the currency, like `USD`. Without it, the field shows just a number. */
  readonly currency = input<string>();
  readonly locale = input('en-US');
  /** By default, the ones of the currency. */
  readonly maxFractionDigits = input(undefined, { transform: (value: unknown) => value == null ? undefined : numberAttribute(value) });

  protected readonly value = signal<number | null>(null);

  private readonly field = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private readonly number = computed(() => new NumberText({
    locale: this.locale(), currency: this.currency(), maxFractionDigits: this.maxFractionDigits(),
  }));
  /** What the field shows before each change, to know what changed and to go back when it is not a number. */
  private shown = '';
  private onChange: (value: number | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    const control = inject(NgControl, { self: true, optional: true });
    if (control) control.valueAccessor = this;
    effect(() => {
      this.number();
      untracked(() => this.showValue());
    });
  }

  writeValue(value: unknown): void {
    const number = value == null || value === '' ? NaN : Number(value);
    this.value.set(Number.isFinite(number) ? number : null);
    this.showValue();
  }

  registerOnChange(onChange: (value: number | null) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(isDisabled: boolean): void {
    this.field.disabled = isDisabled;
  }

  protected onInput(event: Event): void {
    const { isComposing, inputType } = event as InputEvent;
    if (!isComposing) this.readField(inputType);
  }

  /**
   * The browser changes the field first: with the keyboard, by pasting, by dropping a text, with autofill... Then what changed
   * is done again on the number, and the field shows the result.
   */
  protected readField(inputType = ''): void {
    const { shown } = this;
    const { value, selectionEnd } = this.field;
    if (value === shown) return;

    const number = this.number();
    const change = changeOf(shown, value, selectionEnd ?? value.length);
    const [start, end] = [change.start, change.end].map(cursor => number.toDraftCursor(shown, cursor));
    const draft = number.clean(shown);
    const isForward = inputType.endsWith('Forward');
    let result: NumberDraft | undefined;
    if (change.inserted) {
      result = number.insert(draft, { start, end }, number.clean(change.inserted));
    } else if (change.end - change.start === 1) {
      const cursor = isForward ? start : end;
      result = number.delete(draft, { start: cursor, end: cursor }, isForward ? 'forward' : 'backward');
    } else {
      result = number.delete(draft, { start, end }, 'backward');
    }

    if (result) return this.update(result);
    this.show(shown);
    this.moveCursor(isForward ? change.start : change.end);
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (this.field.readOnly || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;

    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      this.step(event.key === 'ArrowUp' ? 1 : -1);
    } else if (event.code === 'NumpadDecimal' && event.key !== 'Delete') {
      // In many keyboards this key is a comma.
      event.preventDefault();
      this.writePoint();
    }
  }

  protected onBlur(): void {
    this.showValue();
    this.onTouched();
  }

  private writePoint(): void {
    const number = this.number();
    const { selectionStart, selectionEnd } = this.field;
    const [start, end] = [selectionStart, selectionEnd].map(cursor => number.toDraftCursor(this.shown, cursor ?? this.shown.length));
    const result = number.insert(number.clean(this.shown), { start, end }, '.');
    if (result) this.update(result);
  }

  private step(change: number): void {
    const number = this.number();
    const text = number.draftOf((this.value() ?? 0) + change);
    const fromTheEnd = number.clean(this.shown).length - number.toDraftCursor(this.shown, this.field.selectionEnd ?? this.shown.length);
    this.update({ text, cursor: this.shown ? Math.max(0, text.length - fromTheEnd) : text.length });
  }

  private update(draft: NumberDraft): void {
    const number = this.number();
    const value = number.valueOf(draft.text);
    this.show(number.format(draft.text));
    this.moveCursor(number.toShownCursor(this.shown, draft));
    if (value === this.value()) return;
    this.value.set(value);
    this.onChange(value);
  }

  private showValue(): void {
    const number = this.number();
    this.show(number.format(number.draftOf(this.value())));
  }

  private show(text: string): void {
    this.shown = text;
    this.field.value = text;
  }

  /** Only with the focus: in Safari, this would give it to the field. */
  private moveCursor(cursor: number): void {
    const { activeElement } = this.field.getRootNode() as Document | ShadowRoot;
    if (activeElement === this.field) this.field.setSelectionRange(cursor, cursor);
  }
}

interface TextChange {
  /** What is no longer there goes from `start` to `end`. */
  readonly start: number;
  readonly end: number;
  readonly inserted: string;
}

/** How a text became another one, when the cursor was left after the change. */
function changeOf(before: string, after: string, cursor: number): TextChange {
  const rest = after.slice(cursor);
  if (!before.endsWith(rest)) return { start: 0, end: before.length, inserted: after };
  const end = before.length - rest.length;
  const limit = Math.min(end, cursor);
  let start = 0;
  while (start < limit && before[start] === after[start]) start++;
  return { start, end, inserted: after.slice(start, cursor) };
}
