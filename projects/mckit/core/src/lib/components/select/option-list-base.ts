import { afterRenderEffect, computed, Directive, ElementRef, input, signal, Signal, viewChild } from '@angular/core';
import { FieldPanelBase } from '../field-panel/field-panel-base';
import { findEnabled, NO_OPTION, SelectOption } from './select-option';

let lastId = 0;

/**
 * What the fields with a list of options share: the list, which goes in the body, and its active option. The focus does not
 * go to the options: the list shows which one is active.
 */
@Directive({
  host: {
    '[class.mc-select-disabled]': 'isDisabled()',
    '[class.mc-select-invalid]': 'isInvalid',
  },
})
export abstract class OptionListBase extends FieldPanelBase {
  /** Property of the options with their text, `label` by default. */
  readonly optionLabel = input<string>();
  /** Property of the options that the form gets. Without it, the form gets the whole option. */
  readonly optionValue = input<string>();

  protected readonly listId = `mc-select-list-${++lastId}`;
  protected readonly activeIndex = signal(NO_OPTION);
  protected readonly selectedIndex = computed(() => this.visibleOptions().findIndex(option => this.isSelected(option)));
  protected readonly activeId = computed(() =>
    this.isOpen() && this.activeIndex() in this.visibleOptions() ? `${this.listId}-${this.activeIndex()}` : null);
  protected abstract readonly visibleOptions: Signal<readonly SelectOption[]>;

  private readonly list = viewChild<ElementRef<HTMLElement>>('list');

  constructor() {
    super();
    afterRenderEffect(() => {
      if (this.activeId()) this.reveal(this.activeIndex());
    });
  }

  /** What to do with the option that the user picks. */
  protected abstract choose(option: SelectOption | undefined): void;
  protected abstract isSelected(option: SelectOption): boolean;

  protected override panelContent(): unknown {
    return this.visibleOptions();
  }

  protected override close(): void {
    if (!this.isOpen()) return;
    super.close();
    this.activeIndex.set(NO_OPTION);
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
}
