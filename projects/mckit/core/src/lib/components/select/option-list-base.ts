import {
  afterRenderEffect, booleanAttribute, computed, DestroyRef, Directive, ElementRef, inject, input, signal, Signal, viewChild,
} from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { onOverlayDismiss } from '../../helpers/overlay-dismiss.helper';
import { overlayPlacement } from '../../helpers/overlay-placement.helper';
import { zIndexAbove } from '../../helpers/z-index.helper';
import { findEnabled, NO_OPTION, SelectOption } from './select-option';

/** Over the dialogs and the popovers, which start at 1000. */
const MIN_Z_INDEX = 1001;
/** Space between the field and the list. */
const GUTTER = 2;

let lastId = 0;

/**
 * What the fields with a list of options share: the value of the form, the list in the body and its active option. The focus
 * does not go to the options: the list shows which one is active.
 */
@Directive({
  host: {
    '[class.mc-select-disabled]': 'isDisabled()',
    '[class.mc-select-invalid]': 'isInvalid',
  },
})
export abstract class OptionListBase implements ControlValueAccessor {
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

  protected readonly listId = `mc-select-list-${++lastId}`;
  protected readonly isOpen = signal(false);
  protected readonly activeIndex = signal(NO_OPTION);
  protected readonly isDisabled = computed(() => this.disabled() || this.isControlDisabled());
  protected readonly selectedIndex = computed(() => this.visibleOptions().findIndex(option => this.isSelected(option)));
  protected readonly activeId = computed(() =>
    this.isOpen() && this.activeIndex() in this.visibleOptions() ? `${this.listId}-${this.activeIndex()}` : null);
  protected readonly value = signal<unknown>(undefined);
  protected readonly field = viewChild.required<ElementRef<HTMLElement>>('field');
  protected abstract readonly visibleOptions: Signal<readonly SelectOption[]>;
  protected notifyChange: (value: unknown) => void = () => undefined;
  protected notifyTouched: () => void = () => undefined;

  private readonly isControlDisabled = signal(false);
  private readonly control = inject(NgControl, { self: true, optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');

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

  /** What to do with the option that the user picks. */
  protected abstract choose(option: SelectOption | undefined): void;
  protected abstract isSelected(option: SelectOption): boolean;

  protected onBlur(): void {
    if (!this.isOpen()) this.notifyTouched();
  }

  protected close(): void {
    if (!this.isOpen()) return;
    const { activeElement } = this.host.ownerDocument;
    // The focus would be lost with the list.
    if (this.panel()?.nativeElement.contains(activeElement)) this.focusField();
    this.isOpen.set(false);
    this.activeIndex.set(NO_OPTION);
    this.notifyTouched();
  }

  protected focusField(): void {
    this.field().nativeElement.focus({ preventScroll: true });
  }

  /** Without an active option it starts from the chosen one or, if there is none, from the edge of the list. */
  protected moveActive(step: 1 | -1): void {
    const options = this.visibleOptions();
    const isActive = this.activeIndex() in options;
    const edge = step === 1 ? 0 : options.length - 1;
    const start = isActive ? this.activeIndex() + step : this.selectedIndex() in options ? this.selectedIndex() : edge;
    const index = findEnabled(options, start, step);
    if (index !== NO_OPTION) this.activeIndex.set(index);
  }

  /** Scrolls the list just enough to show the option, and leaves the page where it is. */
  protected reveal(index: number): void {
    const list = this.list()?.nativeElement;
    const option = list?.querySelector<HTMLElement>(`#${this.listId}-${index}`);
    if (!list || !option) return;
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
