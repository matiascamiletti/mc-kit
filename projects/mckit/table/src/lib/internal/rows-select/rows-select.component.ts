import {
  ChangeDetectionStrategy, ChangeDetectorRef, Component, computed, ElementRef, inject, input, OnDestroy, output, signal,
  viewChild,
} from '@angular/core';
import { TableIcon } from '../icon/icon.component';
import { uniqueId } from '../unique-id';
import { listenOverlayClose } from './overlay-listeners';
import { OverlayPosition, overlayPosition } from './overlay-position';

const TYPEAHEAD_RESET_MS = 500;
const NO_OPTION = -1;

/** The key was meant for the list, so the elements around it must not react too. */
function consume(event: KeyboardEvent) {
  event.preventDefault();
  event.stopPropagation();
}

/** Dropdown to choose the page size. */
@Component({
  selector: 'p-select',
  imports: [TableIcon],
  templateUrl: './rows-select.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  host: {
    class: 'p-select p-component p-inputwrapper p-inputwrapper-filled',
    '[id]': 'id',
    '[class.p-disabled]': 'disabled()',
    '[class.p-focus]': 'focused()',
    '[class.p-inputwrapper-focus]': 'focused() || open()',
    '[class.p-select-open]': 'open()',
    '(click)': 'onHostClick($event)',
  },
})
export class RowsSelect implements OnDestroy {
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly options = input.required<readonly number[]>();
  readonly value = input.required<number>();
  readonly label = input.required<string>();
  readonly disabled = input(false);
  readonly valueChange = output<number>();

  private readonly combobox = viewChild.required<ElementRef<HTMLElement>>('combobox');
  private readonly overlay = viewChild<ElementRef<HTMLElement>>('overlay');

  protected readonly id = uniqueId('mc-table-rows');
  protected readonly open = signal(false);
  protected readonly focused = signal(false);
  protected readonly activeIndex = signal(NO_OPTION);
  protected readonly position = signal<OverlayPosition | null>(null);
  protected readonly minWidth = signal(0);
  protected readonly activeId = computed(() =>
    this.open() && this.activeIndex() !== NO_OPTION ? `${this.id}_${this.activeIndex()}` : null);

  private stopListening: (() => void) | null = null;
  private typed = '';
  private typeaheadTimer: ReturnType<typeof setTimeout> | undefined;

  ngOnDestroy() {
    clearTimeout(this.typeaheadTimer);
    this.stopListening?.();
  }

  protected onHostClick(event: MouseEvent) {
    if (this.disabled() || this.isInOverlay(event.target as Element)) return;
    if (this.open()) this.hide();
    else this.show();
    this.focusCombobox();
  }

  protected choose(index: number) {
    const option = this.options()[index];
    this.hide();
    if (option !== undefined && option !== this.value()) this.valueChange.emit(option);
  }

  protected onOptionClick(index: number) {
    this.choose(index);
    this.focusCombobox();
  }

  protected onKeyDown(event: KeyboardEvent) {
    if (this.disabled()) return;
    switch (event.code) {
      case 'ArrowDown': return this.onArrow(event, 1);
      case 'ArrowUp': return this.onArrow(event, -1);
      case 'Home': return this.onEdge(event, 0);
      case 'End': return this.onEdge(event, this.options().length - 1);
      case 'PageUp':
      case 'PageDown': return event.preventDefault();
      case 'Enter':
      case 'NumpadEnter':
      case 'Space': return this.onConfirm(event);
      case 'Escape': return this.onEscape(event);
      case 'Tab': return this.open() ? this.choose(this.activeIndex()) : undefined;
      default: return this.onType(event);
    }
  }

  private onArrow(event: KeyboardEvent, step: 1 | -1) {
    if (!this.open()) this.show();
    else if (event.altKey && step === -1) this.choose(this.activeIndex());
    else this.activate(this.activeIndex() + step);
    consume(event);
  }

  private onEdge(event: KeyboardEvent, index: number) {
    this.show();
    this.activate(index);
    event.preventDefault();
  }

  private onConfirm(event: KeyboardEvent) {
    if (!this.open()) {
      this.show();
      consume(event);
      return;
    }
    this.choose(this.activeIndex());
    event.preventDefault();
  }

  private onEscape(event: KeyboardEvent) {
    if (!this.open()) return;
    this.hide();
    consume(event);
  }

  private onType(event: KeyboardEvent) {
    if (event.key.length !== 1 || event.metaKey || event.ctrlKey || event.altKey) return;
    this.show();
    this.typed += event.key;
    const match = this.options().findIndex(option => String(option).startsWith(this.typed));
    if (match !== NO_OPTION) this.activate(match);
    clearTimeout(this.typeaheadTimer);
    this.typeaheadTimer = setTimeout(() => { this.typed = ''; }, TYPEAHEAD_RESET_MS);
  }

  protected activate(index: number) {
    this.activeIndex.set(Math.min(Math.max(index, 0), this.options().length - 1));
  }

  private show() {
    if (this.open()) return;
    this.activeIndex.set(this.options().indexOf(this.value()));
    this.minWidth.set(this.host.offsetWidth);
    this.open.set(true);
    // Render now: the overlay has to be measured, and then placed, before it is painted.
    this.changeDetector.detectChanges();
    this.place();
    this.changeDetector.detectChanges();
    this.stopListening = listenOverlayClose(this.host, () => this.hide());
  }

  private hide() {
    this.open.set(false);
    this.position.set(null);
    this.activeIndex.set(NO_OPTION);
    this.typed = '';
    this.stopListening?.();
    this.stopListening = null;
  }

  private place() {
    const overlay = this.overlay()?.nativeElement;
    if (!overlay) return;
    const { top, left } = this.host.getBoundingClientRect();
    const anchor = { top, left, width: this.host.offsetWidth, height: this.host.offsetHeight };
    const { clientWidth: width, clientHeight: height } = this.host.ownerDocument.documentElement;
    this.position.set(overlayPosition(anchor, { width: overlay.offsetWidth, height: overlay.offsetHeight }, { width, height }));
  }

  /** Choosing an option may take the overlay out of the page before the click gets to the host. */
  private isInOverlay(target: Element): boolean {
    const overlay = target.closest('.p-overlay');
    return !!overlay && !overlay.contains(this.host);
  }

  private focusCombobox() {
    this.combobox().nativeElement.focus({ preventScroll: true });
  }
}
