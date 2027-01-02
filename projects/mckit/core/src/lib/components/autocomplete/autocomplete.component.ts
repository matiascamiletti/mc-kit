import { booleanAttribute, ChangeDetectionStrategy, Component, computed, ErrorHandler, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, finalize, Observable, Subject, switchMap, tap, timer } from 'rxjs';
import { OptionListBase } from '../select/option-list-base';
import { NO_OPTION, optionLabel, SelectOption, toSelectOption } from '../select/select-option';

/** It waits for a pause this long before it searches, so there is not a search for each letter. */
const TYPING_PAUSE_MS = 300;

/**
 * A text field for Angular forms that suggests options while the user writes. The form gets the option that the user chooses
 * or, if none is chosen, the text. The list goes in the body, so nothing cuts it off, and the focus stays in the field.
 */
@Component({
  selector: 'mc-autocomplete',
  templateUrl: './autocomplete.component.html',
  styleUrl: './autocomplete.component.css',
  // The form does not notify when its control becomes invalid or dirty, so it is read in each check.
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { class: 'mc-autocomplete' },
})
export class MCAutocompleteComponent extends OptionListBase {
  /** Looks for the options with what the user wrote. Only the last search counts: the previous one is cancelled. */
  readonly search = input.required<(query: string) => Observable<readonly unknown[]>>();
  /** Shows a button to leave the field empty, with `null`. */
  readonly showClear = input(false, { transform: booleanAttribute });

  protected readonly text = signal('');
  protected readonly isSearching = signal(false);
  protected override readonly visibleOptions = computed(() =>
    this.options().map(option => toSelectOption(option, this.optionLabel(), this.optionValue())));

  private readonly options = signal<readonly unknown[]>([]);
  private readonly queries = new Subject<string>();
  private readonly errorHandler = inject(ErrorHandler);

  constructor() {
    super();
    this.queries.pipe(
      switchMap(query => query.trim() ? this.optionsFor(query) : EMPTY),
      takeUntilDestroyed(),
    ).subscribe(options => this.show(options));
  }

  override writeValue(value: unknown): void {
    super.writeValue(value);
    this.text.set(this.textOf(value));
    this.cancelSearch();
    this.close();
  }

  protected onInput(text: string): void {
    this.text.set(text);
    this.change(text || null);
    this.activeIndex.set(NO_OPTION);
    this.queries.next(text);
    if (!text) this.close();
  }

  protected onClear(): void {
    this.text.set('');
    this.change(null);
    this.cancelSearch();
    this.close();
    this.focusField();
  }

  protected override onBlur(): void {
    // The field still has the focus when it is the whole window that loses it.
    const field = this.field().nativeElement;
    if (field.ownerDocument.activeElement !== field) this.cancelSearch();
    super.onBlur();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.isComposing || !this.isOpen() || !this.onListKey(event)) return;
    // What is around the field, like a dialog, should not use the same key.
    event.preventDefault();
    event.stopPropagation();
  }

  protected override choose(option: SelectOption | undefined): void {
    if (option?.isDisabled) return;
    if (option) {
      this.text.set(option.label);
      this.change(option.value);
    }
    this.cancelSearch();
    this.close();
    this.focusField();
  }

  /** The list only has what could be written instead: it closes when something is chosen. */
  protected override isSelected(): boolean {
    return false;
  }

  /** Returns if the key was used. The other ones are for the text. */
  private onListKey({ key, altKey }: KeyboardEvent): boolean {
    const active = this.visibleOptions()[this.activeIndex()];
    switch (key) {
      case 'ArrowDown':
        this.moveActive(1);
        return true;
      case 'ArrowUp':
        if (altKey) this.choose(active);
        else this.moveActive(-1);
        return true;
      case 'PageUp':
      case 'PageDown':
        // They only scroll the list.
        this.reveal(key === 'PageUp' ? 0 : this.visibleOptions().length - 1);
        return true;
      case 'Enter':
        this.choose(active);
        return true;
      case 'Escape':
        this.cancelSearch();
        this.close();
        return true;
      case 'Tab':
        // The browser goes on from the field.
        this.choose(active);
        return false;
      case 'ArrowLeft':
      case 'ArrowRight':
      case 'Home':
      case 'End':
        this.activeIndex.set(NO_OPTION);
    }
    return false;
  }

  private optionsFor(query: string): Observable<readonly unknown[]> {
    return timer(TYPING_PAUSE_MS).pipe(
      tap(() => this.isSearching.set(true)),
      switchMap(() => this.search()(query)),
      catchError((error: unknown) => {
        this.errorHandler.handleError(error);
        return EMPTY;
      }),
      finalize(() => this.isSearching.set(false)),
    );
  }

  private show(options: readonly unknown[]): void {
    this.isSearching.set(false);
    if (this.isDisabled()) return;
    this.options.set(options);
    this.activeIndex.set(NO_OPTION);
    this.isOpen.set(true);
  }

  private cancelSearch(): void {
    this.queries.next('');
  }

  private change(value: unknown): void {
    this.value.set(value);
    this.notifyChange(value);
  }

  /** A value that came from outside may not be the text of its option, which is not known. */
  private textOf(value: unknown): string {
    const label = optionLabel(value, this.optionLabel());
    return label || value == null || typeof value === 'object' ? label : String(value);
  }
}
