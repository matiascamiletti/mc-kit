import { booleanAttribute, computed, Directive, ElementRef, input, output, signal, Signal, viewChild } from '@angular/core';
import { MCSelectFilterEvent } from '../../entities/mc-select';
import { OptionListBase } from './option-list-base';
import { findByText, findEnabled, NO_OPTION, searchOptions, SelectOption } from './select-option';

/** What the user types is one text until there is a pause this long. */
const TYPING_PAUSE_MS = 500;

/**
 * What `mc-select` and `mc-multi-select` share: a button that opens the list, the search and the keyboard. The focus stays in
 * the field, or in what the list has above its options.
 */
@Directive({
  host: {
    '(click)': 'toggle()',
  },
})
export abstract class SelectBase extends OptionListBase {
  readonly options = input<readonly unknown[] | null>();
  /** The options are on their way: the list cannot be opened yet. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Shows a field to search in the list. */
  readonly filter = input(false, { transform: booleanAttribute });
  readonly onFilter = output<MCSelectFilterEvent>();

  protected readonly search = signal('');
  protected override readonly visibleOptions = computed(() => searchOptions(this.allOptions(), this.search()));
  protected readonly searchField = viewChild<ElementRef<HTMLElement>>('searchField');
  protected abstract readonly allOptions: Signal<readonly SelectOption[]>;
  /** Text of what is chosen, if there is something. */
  protected abstract readonly text: Signal<string>;

  private typed = '';
  private typedAt = 0;

  protected toggle(): void {
    if (this.isOpen()) {
      this.close();
    } else if (this.open()) {
      // Safari does not focus the buttons that are clicked.
      this.focusField();
    }
  }

  protected onSearch(filter: string): void {
    this.search.set(filter);
    this.activeIndex.set(NO_OPTION);
    this.onFilter.emit({ filter });
  }

  /** The keys of the field, and the ones of the search field that are not for its text. */
  protected onKeydown(event: KeyboardEvent): void {
    if (event.isComposing || !(this.isOpen() ? this.onListKey(event) : this.onFieldKey(event))) return;
    // What is around the field, like a dialog, should not use the same key.
    event.preventDefault();
    event.stopPropagation();
  }

  /** The key was for the list: pages that send their form when Enter goes up should not get it, nor Firefox click with Space. */
  protected onKeyup(event: KeyboardEvent): void {
    if (event.key === 'Enter') event.stopPropagation();
    if (event.key === ' ') event.preventDefault();
  }

  /** Returns if the key was used. */
  protected onFieldKey(event: KeyboardEvent): boolean {
    const { key } = event;
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' '].includes(key) && !isText(event)) return false;
    if (!this.open()) return false;
    if (key === 'ArrowUp') this.moveActive(-1);
    else if (key === 'Home' || key === 'End') this.activateEdge(key);
    else if (key !== ' ' && isText(event)) this.onType(key);
    return true;
  }

  /** Returns if the key was used. */
  protected onListKey(event: KeyboardEvent): boolean {
    const { key } = event;
    const isSearching = event.target === this.searchField()?.nativeElement;
    const active = this.visibleOptions()[this.activeIndex()];
    switch (key) {
      case 'ArrowDown':
        this.moveActive(1);
        return true;
      case 'ArrowUp':
        if (event.altKey) this.choose(active);
        else this.moveActive(-1);
        return true;
      case 'PageUp':
      case 'PageDown':
        // They only scroll the list.
        this.reveal(key === 'PageUp' ? 0 : this.visibleOptions().length - 1);
        return true;
      case 'Enter':
        // While searching, there may be nothing to choose yet.
        if (active || !isSearching) this.choose(active);
        return true;
      case 'Escape':
        this.close();
        this.focusField();
        return true;
      case 'Tab':
        // The browser goes on from the field.
        this.choose(active);
        return false;
    }
    if (isSearching) return false;
    if (key === 'Home' || key === 'End') this.activateEdge(key);
    else if (key === ' ') this.choose(active);
    else if (isText(event)) this.onType(key);
    else return false;
    return true;
  }

  /** Returns if the list is open. */
  protected open(): boolean {
    if (this.isDisabled() || this.loading()) return false;
    this.activeIndex.set(this.selectedIndex());
    this.isOpen.set(true);
    return true;
  }

  protected override close(): void {
    super.close();
    this.typed = '';
  }

  private activateEdge(key: 'Home' | 'End'): void {
    const options = this.visibleOptions();
    this.activeIndex.set(key === 'Home' ? findEnabled(options, 0, 1) : findEnabled(options, options.length - 1, -1));
  }

  /** Goes to the option that starts with what is being typed. */
  private onType(character: string): void {
    const now = performance.now();
    this.typed = now - this.typedAt > TYPING_PAUSE_MS ? character : this.typed + character;
    this.typedAt = now;
    const index = findByText(this.visibleOptions(), this.typed);
    if (index !== NO_OPTION) this.activeIndex.set(index);
  }
}

/** If the key writes something, and is not a shortcut. */
function isText({ key, ctrlKey, metaKey, altKey }: KeyboardEvent): boolean {
  return key.length === 1 && !ctrlKey && !metaKey && !altKey;
}
