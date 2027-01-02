import {
  afterRenderEffect, booleanAttribute, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, output, signal, viewChild,
} from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { MCSelectChangeEvent, MCSelectFilterEvent } from '../../entities/mc-select';
import { deepEquals } from '../../helpers/deep-equals.helper';
import { onOverlayDismiss } from '../../helpers/overlay-dismiss.helper';
import { overlayPlacement } from '../../helpers/overlay-placement.helper';
import { zIndexAbove } from '../../helpers/z-index.helper';
import { findByText, findEnabled, NO_OPTION, optionLabel, searchOptions, SelectOption, toSelectOption } from './select-option';

/** Over the dialogs and the popovers, which start at 1000. */
const MIN_Z_INDEX = 1001;
/** Space between the field and the list. */
const GUTTER = 2;
/** What the user types is one text until there is a pause this long. */
const TYPING_PAUSE_MS = 500;

let lastId = 0;

/**
 * A field for Angular forms to choose one option of a list. The list goes in the body, so nothing cuts it off. The focus
 * stays in the field, or in the search field of the list, and the list shows which option is active.
 */
@Component({
  selector: 'mc-select',
  templateUrl: './select.component.html',
  styleUrl: './select.component.css',
  // The form does not notify when its control becomes invalid or dirty, so it is read in each check.
  changeDetection: ChangeDetectionStrategy.Eager,
  host: {
    class: 'mc-select',
    '[class.mc-select-disabled]': 'isDisabled()',
    '[class.mc-select-invalid]': 'isInvalid',
    '(click)': 'toggle()',
  },
})
export class MCSelectComponent implements ControlValueAccessor {
  readonly options = input<readonly unknown[] | null>();
  /** Property of the options with their text, `label` by default. */
  readonly optionLabel = input<string>();
  /** Property of the options that the form gets. Without it, the form gets the whole option. */
  readonly optionValue = input<string>();
  readonly placeholder = input<string>();
  /** The `id` of the field, for the `for` of its label. */
  readonly inputId = input<string>();
  /** Name of the field for screen readers, when it has no label. */
  readonly ariaLabel = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The options are on their way: the list cannot be opened yet. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Shows a field to search in the list. */
  readonly filter = input(false, { transform: booleanAttribute });
  readonly onChange = output<MCSelectChangeEvent>();
  readonly onFilter = output<MCSelectFilterEvent>();

  protected readonly listId = `mc-select-list-${++lastId}`;
  protected readonly isOpen = signal(false);
  protected readonly search = signal('');
  protected readonly activeIndex = signal(NO_OPTION);
  protected readonly isDisabled = computed(() => this.disabled() || this.isControlDisabled());
  protected readonly visibleOptions = computed(() => searchOptions(this.allOptions(), this.search()));
  protected readonly selectedIndex = computed(() => this.visibleOptions().findIndex(option => this.isSelected(option)));
  protected readonly activeId = computed(() =>
    this.isOpen() && this.activeIndex() in this.visibleOptions() ? `${this.listId}-${this.activeIndex()}` : null);
  /** Text of what is chosen, if there is something. */
  protected readonly text = computed(() => {
    const selected = this.allOptions().find(option => this.isSelected(option));
    if (selected) return selected.label;
    // The value is a whole option, so its text is known even if it is not in the list.
    return this.optionValue() ? '' : optionLabel(this.value(), this.optionLabel());
  });

  private readonly allOptions = computed(() =>
    (this.options() ?? []).map(option => toSelectOption(option, this.optionLabel(), this.optionValue())));
  private readonly value = signal<unknown>(undefined);
  private readonly isControlDisabled = signal(false);
  private readonly control = inject(NgControl, { self: true, optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly field = viewChild.required<ElementRef<HTMLElement>>('field');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly searchField = viewChild<ElementRef<HTMLElement>>('searchField');
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private typed = '';
  private typedAt = 0;
  private notifyChange: (value: unknown) => void = () => undefined;
  private notifyTouched: () => void = () => undefined;

  constructor() {
    if (this.control) this.control.valueAccessor = this;
    let panel: HTMLElement | undefined;
    afterRenderEffect(onCleanup => {
      panel = this.panel()?.nativeElement;
      if (!panel) return;
      panel.style.zIndex = String(zIndexAbove(this.host, MIN_Z_INDEX));
      panel.style.minWidth = `${this.host.offsetWidth}px`;
      this.host.ownerDocument.body.append(panel);

      const controller = new AbortController();
      onCleanup(() => controller.abort());
      onOverlayDismiss(this.host, panel, () => this.close(), controller.signal);
    });
    // Its size changes with the options.
    afterRenderEffect(() => {
      this.visibleOptions();
      const element = this.panel()?.nativeElement;
      if (element) this.place(element);
    });
    // Once it is in its place, or the page would scroll to it.
    afterRenderEffect(() => this.searchField()?.nativeElement.focus({ preventScroll: true }));
    afterRenderEffect(() => {
      if (this.activeId()) this.reveal(this.activeIndex());
    });
    // Angular only removes what is still where the component is.
    inject(DestroyRef).onDestroy(() => panel?.remove());
  }

  protected get isInvalid(): boolean {
    return !!this.control?.invalid && !!this.control.dirty;
  }

  writeValue(value: unknown): void {
    this.value.set(value);
    this.search.set('');
  }

  registerOnChange(notifyChange: (value: unknown) => void): void {
    this.notifyChange = notifyChange;
  }

  registerOnTouched(notifyTouched: () => void): void {
    this.notifyTouched = notifyTouched;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isControlDisabled.set(isDisabled);
  }

  protected toggle(): void {
    if (this.isOpen()) {
      this.close();
    } else if (this.open()) {
      // Safari does not focus the buttons that are clicked.
      this.focusField();
    }
  }

  protected choose(option: SelectOption | undefined): void {
    if (option?.isDisabled) return;
    if (option && !this.isSelected(option)) {
      this.value.set(option.value);
      this.notifyChange(option.value);
      this.onChange.emit({ value: option.value });
    }
    this.close();
    this.focusField();
  }

  protected onSearch(filter: string): void {
    this.search.set(filter);
    this.activeIndex.set(NO_OPTION);
    this.onFilter.emit({ filter });
  }

  protected onBlur(): void {
    if (!this.isOpen()) this.notifyTouched();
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
  private onFieldKey(event: KeyboardEvent): boolean {
    const { key } = event;
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' '].includes(key) && !isText(event)) return false;
    if (!this.open()) return false;
    if (key === 'ArrowUp') this.moveActive(-1);
    else if (key === 'Home' || key === 'End') this.activateEdge(key);
    else if (key !== ' ' && isText(event)) this.onType(key);
    return true;
  }

  /** Returns if the key was used. */
  private onListKey(event: KeyboardEvent): boolean {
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
  private open(): boolean {
    if (this.isDisabled() || this.loading()) return false;
    this.activeIndex.set(this.selectedIndex());
    this.isOpen.set(true);
    return true;
  }

  private close(): void {
    if (!this.isOpen()) return;
    const { activeElement } = this.host.ownerDocument;
    // The focus would be lost with the list.
    if (this.panel()?.nativeElement.contains(activeElement)) this.focusField();
    this.isOpen.set(false);
    this.activeIndex.set(NO_OPTION);
    this.typed = '';
    this.notifyTouched();
  }

  private focusField(): void {
    this.field().nativeElement.focus({ preventScroll: true });
  }

  private isSelected(option: SelectOption): boolean {
    return deepEquals(option.value, this.value());
  }

  /** Without an active option it starts from the chosen one or, if there is none, from the edge of the list. */
  private moveActive(step: 1 | -1): void {
    const options = this.visibleOptions();
    const isActive = this.activeIndex() in options;
    const edge = step === 1 ? 0 : options.length - 1;
    const start = isActive ? this.activeIndex() + step : this.selectedIndex() in options ? this.selectedIndex() : edge;
    const index = findEnabled(options, start, step);
    if (index !== NO_OPTION) this.activeIndex.set(index);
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

  /** Scrolls the list just enough to show the option, and leaves the page where it is. */
  private reveal(index: number): void {
    const list = this.list()?.nativeElement;
    const option = list?.children[index];
    if (!list || !(option instanceof HTMLElement)) return;
    const bottom = option.offsetTop + option.offsetHeight;
    list.scrollTop = Math.max(Math.min(list.scrollTop, option.offsetTop), bottom - list.clientHeight);
  }

  /** Below the field, or above it when there is no room. */
  private place(panel: HTMLElement): void {
    const { documentElement } = panel.ownerDocument;
    const viewport = { width: documentElement.clientWidth, height: documentElement.clientHeight };
    const size = { width: panel.offsetWidth, height: panel.offsetHeight, gutter: GUTTER };
    const { side, left, top } = overlayPlacement(this.host.getBoundingClientRect(), size, viewport);
    panel.style.left = `${left + documentElement.scrollLeft}px`;
    panel.style.top = `${top + documentElement.scrollTop}px`;
    panel.toggleAttribute('data-top', side === 'top');
  }
}

/** If the key writes something, and is not a shortcut. */
function isText({ key, ctrlKey, metaKey, altKey }: KeyboardEvent): boolean {
  return key.length === 1 && !ctrlKey && !metaKey && !altKey;
}
