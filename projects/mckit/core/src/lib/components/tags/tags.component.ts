import { booleanAttribute, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, signal, viewChild, viewChildren } from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { optionLabel } from '../select/select-option';

/**
 * A field for Angular forms to write a list of texts. Enter adds what is written, and each one has a button to remove it. With
 * the keyboard, the left arrow goes from the empty field to those buttons.
 */
@Component({
  selector: 'mc-tags',
  templateUrl: './tags.component.html',
  styleUrl: './tags.component.css',
  // The form does not notify when its control becomes invalid or dirty, so it is read in each check.
  changeDetection: ChangeDetectionStrategy.Eager,
  host: {
    class: 'mc-tags',
    '[class.mc-tags-disabled]': 'isDisabled()',
    '[class.mc-tags-invalid]': 'isInvalid',
    '(click)': 'focusField()',
  },
})
export class MCTagsComponent implements ControlValueAccessor {
  /** The `id` of the field, for the `for` of its label. */
  readonly inputId = input<string>();
  /** Name of the field for screen readers, when it has no label. */
  readonly ariaLabel = input<string>();
  /** Text of the field while there are no tags. */
  readonly placeholder = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly tags = signal<readonly unknown[]>([]);
  protected readonly labels = computed(() => this.tags().map(tag => optionLabel(tag)));
  protected readonly isDisabled = computed(() => this.disabled() || this.isControlDisabled());
  /** What screen readers say when the tags change. */
  protected readonly status = signal('');

  private readonly isControlDisabled = signal(false);
  private readonly control = inject(NgControl, { self: true, optional: true });
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('button');
  private notifyChange: (tags: readonly unknown[]) => void = () => undefined;
  private notifyTouched: () => void = () => undefined;

  constructor() {
    if (this.control) this.control.valueAccessor = this;
  }

  protected get isInvalid(): boolean {
    return !!this.control?.invalid && !!this.control.dirty;
  }

  writeValue(tags: unknown): void {
    this.tags.set(Array.isArray(tags) ? tags : []);
    this.status.set('');
  }

  registerOnChange(notifyChange: (tags: readonly unknown[]) => void): void {
    this.notifyChange = notifyChange;
  }

  registerOnTouched(notifyTouched: () => void): void {
    this.notifyTouched = notifyTouched;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isControlDisabled.set(isDisabled);
  }

  protected onBlur(): void {
    this.notifyTouched();
  }

  protected onFieldKeydown(event: KeyboardEvent): void {
    const field = this.field().nativeElement;
    // While composing a character, the keys are for the keyboard of the system.
    if (event.isComposing) return;
    if (event.key === 'Enter' && field.value.trim()) {
      // It would also send the form.
      event.preventDefault();
      this.add(field.value.trim());
    } else if (event.key === 'Backspace' && !field.value && this.tags().length) {
      this.remove(this.tags().length - 1);
    } else if (event.key === 'ArrowLeft' && !field.value && this.tags().length) {
      event.preventDefault();
      this.focusButton(this.tags().length - 1);
    }
  }

  protected onTagKeydown(event: KeyboardEvent, index: number): void {
    switch (event.key) {
      case 'ArrowLeft':
        this.focusButton(Math.max(index - 1, 0));
        break;
      case 'ArrowRight':
        this.focusButton(index + 1);
        break;
      case 'Backspace':
      case 'Delete':
        this.remove(index);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  protected remove(index: number): void {
    this.status.set(`${this.labels()[index]} removed`);
    this.change(this.tags().filter((_, i) => i !== index));
    // The focus would be lost with the button.
    this.focusField();
  }

  protected focusField(): void {
    this.field().nativeElement.focus();
  }

  private add(tag: string): void {
    if (this.tags().includes(tag)) {
      this.status.set(`${tag} is already there`);
      return;
    }
    this.field().nativeElement.value = '';
    this.status.set(`${tag} added`);
    this.change([...this.tags(), tag]);
  }

  /** After the last tag comes the field. */
  private focusButton(index: number): void {
    (this.buttons()[index] ?? this.field()).nativeElement.focus();
  }

  private change(tags: readonly unknown[]): void {
    this.tags.set(tags);
    this.notifyChange(tags);
  }
}
