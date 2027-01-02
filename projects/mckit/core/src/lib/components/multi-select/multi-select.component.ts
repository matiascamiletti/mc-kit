import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute, ChangeDetectionStrategy, Component, computed, contentChild, ElementRef, input, output, TemplateRef, viewChild,
} from '@angular/core';
import { MCMultiSelectChangeEvent, MCMultiSelectGroup } from '../../entities/mc-multi-select';
import { deepEquals } from '../../helpers/deep-equals.helper';
import { SelectBase } from '../select/select-base';
import { NO_OPTION, optionLabel, SelectOption, toSelectOption } from '../select/select-option';

/** Options that go together in the list, and the position of the first one among all of them. */
interface VisibleGroup {
  readonly label: string | undefined;
  readonly start: number;
  readonly options: SelectOption[];
}

/**
 * A field for Angular forms to choose several options of a list. The list goes in the body, so nothing cuts it off, and it
 * stays open while the user chooses. With the Tab key the focus goes around the field and what is above the options.
 *
 * It can have these templates: `#selectedItems`, for what the field shows, `#option`, for each option, and `#empty`, for when
 * there are none.
 */
@Component({
  selector: 'mc-multi-select',
  imports: [NgTemplateOutlet],
  templateUrl: './multi-select.component.html',
  styleUrls: ['../select/select.component.css', './multi-select.component.css'],
  // The form does not notify when its control becomes invalid or dirty, so it is read in each check.
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { class: 'mc-multi-select' },
})
export class MCMultiSelectComponent extends SelectBase {
  /** With more options than these, the field only shows how many they are. With `null` it always shows all of them. */
  readonly maxSelectedLabels = input<number | null>(3);
  /** Shows a checkbox to choose all the options of the list, or none. */
  readonly showToggleAll = input(true, { transform: booleanAttribute });
  /** Shows a button to leave the field empty, with `null`. */
  readonly showClear = input(false, { transform: booleanAttribute });
  /** The options are `{ label, items }`, with the title and the options of each group. */
  readonly group = input(false, { transform: booleanAttribute });
  /** Properties of the options where the search looks, with commas between them. By default, only their text. */
  readonly filterBy = input<string>();
  /** Forgets the search when the list closes. */
  readonly resetFilterOnHide = input(false, { transform: booleanAttribute });
  /** Classes for the list, which is in the body. */
  readonly panelClass = input<string>('');
  readonly onChange = output<MCMultiSelectChangeEvent>();
  readonly onShow = output<void>();

  protected readonly selectedItemsTemplate = contentChild<TemplateRef<unknown>>('selectedItems');
  protected readonly optionTemplate = contentChild<TemplateRef<unknown>>('option');
  protected readonly emptyTemplate = contentChild<TemplateRef<unknown>>('empty');
  protected readonly values = computed<readonly unknown[]>(() => {
    const value = this.value();
    return Array.isArray(value) ? value : [];
  });
  /** If each one of the visible options is selected. */
  protected readonly selected = computed(() => this.visibleOptions().map(option => this.isSelected(option)));
  protected readonly isAllSelected = computed(() => {
    const enabled = this.visibleOptions().filter(option => !option.isDisabled);
    return enabled.length > 0 && enabled.every(option => this.isSelected(option));
  });
  /** The whole options that are selected, for the template. */
  protected readonly selectedItems = computed(() =>
    this.optionValue() ? this.allOptions().filter(option => this.isSelected(option)).map(({ source }) => source) : this.values());
  protected readonly names = computed(() => this.values().map(value => this.nameOf(value)).filter(name => name));
  protected override readonly text = computed(() => {
    const [count, max] = [this.values().length, this.maxSelectedLabels()];
    return max !== null && count > max ? `${count} items selected` : this.names().join(', ');
  });
  protected override readonly allOptions = computed(() => {
    const options = this.options() ?? [];
    return this.group()
      ? (options as readonly MCMultiSelectGroup[]).flatMap(({ label, items }) => items.map(option => this.toOption(option, label)))
      : options.map(option => this.toOption(option));
  });
  protected readonly visibleGroups = computed(() => this.visibleOptions().reduce<VisibleGroup[]>((groups, option, index) => {
    const last = groups.at(-1);
    if (last && last.label === option.group) last.options.push(option);
    else groups.push({ label: option.group, start: index, options: [option] });
    return groups;
  }, []));

  private readonly knownValues = computed(() => new Set(this.values()));
  private readonly toggleAll = viewChild<ElementRef<HTMLElement>>('toggleAll');

  protected onClear(event: Event): void {
    // It is also a click in the field.
    event.stopPropagation();
    this.change(null);
  }

  /** Only what is in the list changes: what the search hides stays as it is. */
  protected onToggleAll(box: HTMLInputElement): void {
    if (this.isAllSelected()) {
      const removed = this.visibleOptions().filter(option => !option.isDisabled);
      this.change(this.values().filter(value => !removed.some(option => deepEquals(option.value, value))));
    } else {
      this.selectRange(0, this.visibleOptions().length - 1);
    }
    // The browser has already changed the box, but there may be nothing to select.
    box.checked = this.isAllSelected();
  }

  protected override choose(option: SelectOption | undefined): void {
    if (!option || option.isDisabled) return;
    const value = this.isSelected(option)
      ? this.values().filter(selected => !deepEquals(selected, option.value))
      : [...this.values(), option.value];
    this.change(value, option.source);
  }

  protected override isSelected({ value }: SelectOption): boolean {
    return this.knownValues().has(value) || (typeof value === 'object' && this.values().some(selected => deepEquals(selected, value)));
  }

  protected override open(): boolean {
    const isOpen = super.open();
    if (isOpen) this.onShow.emit();
    return isOpen;
  }

  protected override close(): void {
    super.close();
    if (this.resetFilterOnHide()) this.search.set('');
  }

  protected override onFieldKey(event: KeyboardEvent): boolean {
    const isUsed = super.onFieldKey(event);
    if (isUsed && this.activeIndex() === NO_OPTION) this.moveActive(1);
    return isUsed;
  }

  protected override onListKey(event: KeyboardEvent): boolean {
    const { key, target, altKey, shiftKey } = event;
    const isCommand = event.ctrlKey || event.metaKey;
    const isInField = target === this.field().nativeElement;
    if (key === 'Tab') return this.moveFocus(target, shiftKey ? -1 : 1);
    // The other keys of the checkbox are its own.
    if (target === this.toggleAll()?.nativeElement && key !== 'Escape') return false;

    const from = this.activeIndex();
    if (isInField && isCommand && key.toLowerCase() === 'a') {
      this.selectRange(0, this.visibleOptions().length - 1);
      return true;
    }
    if (shiftKey && from !== NO_OPTION && (key === 'Enter' || (isInField && key === ' '))) {
      this.selectRange(this.nearestSelected(from), from);
      return true;
    }

    const isUsed = super.onListKey(event);
    if (altKey && key === 'ArrowUp') {
      this.close();
      this.focusField();
    } else if (shiftKey && (key === 'ArrowUp' || key === 'ArrowDown' || (isInField && isCommand && (key === 'Home' || key === 'End')))) {
      const to = this.activeIndex();
      this.selectRange(from === NO_OPTION ? to : from, to);
    }
    return isUsed;
  }

  /** From the field to what is above the options, and back. Returns if there was where to go. */
  private moveFocus(from: EventTarget | null, step: 1 | -1): boolean {
    const stops = [this.field(), this.toggleAll(), this.searchField()].flatMap(stop => stop ? [stop.nativeElement] : []);
    if (stops.length === 1) {
      this.close();
      return false;
    }
    const index = stops.findIndex(stop => stop === from);
    stops.at((index + step) % stops.length)!.focus({ preventScroll: true });
    return true;
  }

  /** Selects the options that are between those two, along with what was already selected. */
  private selectRange(from: number, to: number): void {
    const added = this.visibleOptions()
      .slice(Math.max(Math.min(from, to), 0), Math.max(from, to) + 1)
      .filter(option => !option.isDisabled && !this.isSelected(option))
      .map(({ value }) => value);
    if (added.length) this.change([...this.values(), ...added]);
  }

  private nearestSelected(index: number): number {
    const before = this.selected().lastIndexOf(true, index);
    const nearest = before === NO_OPTION ? this.selected().indexOf(true, index) : before;
    return nearest === NO_OPTION ? index : nearest;
  }

  private change(value: unknown[] | null, itemValue?: unknown): void {
    this.value.set(value);
    this.notifyChange(value);
    this.onChange.emit({ value, itemValue });
  }

  private nameOf(value: unknown): string {
    const option = this.allOptions().find(candidate => deepEquals(candidate.value, value));
    if (option) return option.label;
    // The value is a whole option, so its text is known even if it is not in the list.
    return this.optionValue() ? '' : optionLabel(value, this.optionLabel());
  }

  private toOption(source: unknown, group?: string): SelectOption {
    const searchTexts = this.filterBy()?.split(',').map(property => optionLabel(source, property.trim()));
    return { ...toSelectOption(source, this.optionLabel(), this.optionValue()), source, group, searchTexts };
  }
}
