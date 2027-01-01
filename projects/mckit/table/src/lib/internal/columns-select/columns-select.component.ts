import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy, Component, computed, ElementRef, input, linkedSignal, output, signal, viewChild,
} from '@angular/core';
import { MCColumn } from '@mckit/core';
import { MCColumnsChangeEvent } from '../../entities/columns-change-event';
import { consume, Dropdown, NO_OPTION } from '../dropdown/dropdown.directive';
import { TableIcon } from '../icon/icon.component';
import { OverlayPosition } from '../overlay/overlay-position';
import { zIndexAbove } from '../overlay/z-index';
import { isSelected, nearestMarked, selectionLabel, selectRange, toggleColumn } from './columns-selection';

const MIN_Z_INDEX = 1002;

/** Dropdown to choose several columns. Its list goes in the body, so nothing around the field can cut it. */
@Component({
  selector: 'mc-columns-select',
  imports: [NgTemplateOutlet, TableIcon],
  templateUrl: './columns-select.component.html',
  styleUrl: './columns-select.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ColumnsSelect extends Dropdown {
  readonly options = input.required<readonly MCColumn[]>();
  readonly selected = input.required<readonly MCColumn[]>();
  readonly placeholder = input.required<string>();
  readonly columnsChange = output<MCColumnsChangeEvent>();

  private readonly selectAll = viewChild<ElementRef<HTMLElement>>('selectAll');

  protected readonly zIndex = signal(MIN_Z_INDEX);
  /** Selected columns, up to date even before the last change comes back through the input. */
  protected readonly value = linkedSignal(() => this.selected());
  protected readonly label = computed(() => selectionLabel(this.value(), this.placeholder()));
  /** Whether each option is selected. */
  protected readonly marked = computed(() => this.options().map(column => isSelected(this.value(), column)));
  protected readonly allMarked = computed(() => this.marked().length > 0 && !this.marked().includes(false));

  protected override labels(): readonly string[] {
    return this.options().map(({ title }) => title);
  }

  protected override initialIndex(step: 1 | -1): number {
    const last = this.options().length - 1;
    const marked = step === 1 ? this.marked().indexOf(true) : this.marked().lastIndexOf(true);
    if (marked !== NO_OPTION) return marked;
    return step === 1 ? Math.min(0, last) : last;
  }

  protected override searchStart(): number {
    return Math.max(this.activeIndex(), 0);
  }

  protected override place(overlay: HTMLElement): OverlayPosition {
    const { body, defaultView } = this.host.ownerDocument;
    body.append(overlay);
    this.zIndex.set(zIndexAbove(this.host, MIN_Z_INDEX));
    const field = this.host.getBoundingClientRect();
    const { top, left, placement } = super.place(overlay);
    return {
      top: top + field.top + (defaultView?.scrollY ?? 0),
      left: left + field.left + (defaultView?.scrollX ?? 0),
      placement,
    };
  }

  protected override onKeyDown(event: KeyboardEvent) {
    if (!this.open()) return super.onKeyDown(event);
    const from = this.activeIndex();
    if (event.code === 'Tab') {
      this.selectAll()?.nativeElement.focus();
      event.preventDefault();
    } else if (event.key.toLowerCase() === 'a' && (event.ctrlKey || event.metaKey)) {
      this.addRange(event, 0, this.options().length - 1);
      event.preventDefault();
    } else {
      super.onKeyDown(event);
      if (isSelectingMove(event)) this.addRange(event, from, this.activeIndex());
    }
  }

  protected onHeaderKeyDown(event: KeyboardEvent) {
    if (event.code === 'Tab') {
      this.focusCombobox();
      event.preventDefault();
    } else if (event.code === 'Escape') {
      this.hide();
      this.focusCombobox();
      consume(event);
    }
  }

  protected override confirm(event: KeyboardEvent) {
    const index = this.activeIndex();
    if (event.shiftKey) this.addRange(event, nearestMarked(this.marked(), index), index);
    else this.toggle(event, index);
  }

  protected toggle(originalEvent: Event, index: number) {
    const itemValue = this.options()[index];
    if (itemValue) this.change({ originalEvent, value: toggleColumn(this.value(), itemValue), itemValue });
  }

  protected onToggleAll(event: Event) {
    this.change({ originalEvent: event, value: this.allMarked() ? [] : [...this.options()] });
    // The browser has already changed the box, but without columns there is nothing to select.
    (event.target as HTMLInputElement).checked = this.allMarked();
  }

  private addRange(originalEvent: Event, from: number, to: number) {
    if (from === NO_OPTION || to === NO_OPTION) return;
    const value = selectRange(this.options(), this.value(), from, to);
    if (value.length > this.value().length) this.change({ originalEvent, value });
  }

  private change(event: MCColumnsChangeEvent & { value: MCColumn[] }) {
    this.value.set(event.value);
    this.columnsChange.emit(event);
  }
}

/** With Shift, the arrows select the options they go through. To reach the ends, Ctrl or Cmd are needed as well. */
function isSelectingMove({ code, shiftKey, ctrlKey, metaKey }: KeyboardEvent): boolean {
  const isArrow = code === 'ArrowUp' || code === 'ArrowDown';
  const isEdge = code === 'Home' || code === 'End';
  return shiftKey && (isArrow || (isEdge && (ctrlKey || metaKey)));
}
