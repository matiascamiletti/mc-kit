import {
  afterRenderEffect, booleanAttribute, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, signal, viewChild,
} from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { overlayPlacement } from '../../helpers/overlay-placement.helper';

type Strength = 'weak' | 'medium' | 'strong';

/** Space between the field and the panel, the same as in the CSS. */
const GUTTER = 2;

function strengthOf(password: string): Strength | undefined {
  if (!password) return undefined;
  const kinds = [/[a-z]/, /[A-Z]/, /[0-9]/].filter(kind => kind.test(password)).length;
  if (kinds === 3 && password.length >= 8) return 'strong';
  return kinds >= 2 && password.length >= 6 ? 'medium' : 'weak';
}

/** A password field for Angular forms, with a button that shows what is written and, with `feedback`, how strong it is. */
@Component({
  selector: 'mc-password',
  templateUrl: './password.component.html',
  styleUrl: './password.component.css',
  // The form does not notify when its control becomes invalid or dirty, so it is read in each check.
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { class: 'mc-password' },
})
export class MCPasswordComponent implements ControlValueAccessor {
  /** The `id` of the field, for the `for` of its label. */
  readonly inputId = input<string>();
  /** More classes for the field, like `mc-input-text-ifta` or `mc-input-text-icon`, which leave room for a label or an icon. */
  readonly inputClass = input('');
  readonly name = input<string>();
  readonly placeholder = input<string>();
  /** What password managers should do: `current-password` to fill it in, or `new-password` to suggest one. */
  readonly autocomplete = input<string>();
  /** Shows how strong the password is, while the field has the focus. */
  readonly feedback = input(false, { transform: booleanAttribute });
  readonly promptLabel = input<string>();
  readonly weakLabel = input<string>();
  readonly mediumLabel = input<string>();
  readonly strongLabel = input<string>();

  protected readonly value = signal('');
  protected readonly disabled = signal(false);
  protected readonly isShown = signal(false);
  protected readonly isPanelOpen = signal(false);
  protected readonly strength = computed(() => strengthOf(this.value()));
  protected readonly strengthLabel = computed(() => {
    switch (this.strength()) {
      case 'weak': return this.weakLabel() || 'Weak';
      case 'medium': return this.mediumLabel() || 'Medium';
      case 'strong': return this.strongLabel() || 'Strong';
      default: return this.promptLabel() || 'Enter a password';
    }
  });

  private readonly control = inject(NgControl, { self: true, optional: true });
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    if (this.control) this.control.valueAccessor = this;
    afterRenderEffect(() => {
      const panel = this.panel()?.nativeElement;
      if (panel) this.place(panel);
    });
  }

  protected get isInvalid(): boolean {
    return !!this.control?.invalid && !!this.control.dirty;
  }

  writeValue(value: unknown): void {
    this.value.set(value == null ? '' : String(value));
  }

  registerOnChange(onChange: (value: string) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  protected onInput(value: string): void {
    this.value.set(value);
    this.isPanelOpen.set(true);
    this.onChange(value);
  }

  protected onBlur(): void {
    this.isPanelOpen.set(false);
    this.onTouched();
  }

  /** Above the field when there is no room below. */
  private place(panel: HTMLElement): void {
    const field = this.field().nativeElement;
    const { clientWidth: width, clientHeight: height } = field.ownerDocument.documentElement;
    const size = { width: panel.offsetWidth, height: panel.offsetHeight, gutter: GUTTER };
    const { side } = overlayPlacement(field.getBoundingClientRect(), size, { width, height });
    panel.toggleAttribute('data-top', side === 'top');
  }
}
