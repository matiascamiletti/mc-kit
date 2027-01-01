import { ChangeDetectorRef, computed, Directive, ElementRef, inject, OnDestroy, signal, viewChild } from '@angular/core';
import { uniqueId } from '../unique-id';
import { findByPrefix } from './find-by-prefix';
import { listenOverlayClose } from '../overlay/overlay-listeners';
import { OverlayPosition, overlayPosition } from '../overlay/overlay-position';
import { reveal } from './reveal';

const TYPEAHEAD_RESET_MS = 500;

export const NO_OPTION = -1;

/** The key was meant for the list, so the elements around it must not react too. */
export function consume(event: KeyboardEvent): void {
  event.preventDefault();
  event.stopPropagation();
}

/**
 * Field that opens a list of options: its state, its keyboard and where the list goes. The field always keeps the
 * focus, and the list shows which option is active.
 *
 * The template marks the element that has the focus (`#combobox`), the list as a whole (`#overlay`) and the part
 * of it that scrolls (`#scroller`).
 */
@Directive({ host: { '(click)': 'onHostClick($event)' } })
export abstract class Dropdown implements OnDestroy {
  private readonly changeDetector = inject(ChangeDetectorRef);
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private readonly combobox = viewChild.required<ElementRef<HTMLElement>>('combobox');
  private readonly overlay = viewChild<ElementRef<HTMLElement>>('overlay');
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');

  protected readonly id = uniqueId('mc-table-list');
  protected readonly open = signal(false);
  protected readonly activeIndex = signal(NO_OPTION);
  protected readonly position = signal<OverlayPosition | null>(null);
  protected readonly minWidth = signal(0);
  protected readonly activeId = computed(() =>
    this.open() && this.activeIndex() in this.labels() ? `${this.id}_${this.activeIndex()}` : null);

  /** Unlike `overlay`, it is still here while its closing animation runs. */
  private lastOverlay: HTMLElement | undefined;
  private stopListening: (() => void) | null = null;
  private typed = '';
  private typeaheadTimer: ReturnType<typeof setTimeout> | undefined;

  /** Text of the options, in the order they are shown. */
  protected abstract labels(): readonly string[];
  /** Option that is active when the list opens moving forwards (`1`) or backwards (`-1`). */
  protected abstract initialIndex(step: 1 | -1): number;
  /** Picks the active option. */
  protected abstract confirm(event: KeyboardEvent): void;

  ngOnDestroy() {
    clearTimeout(this.typeaheadTimer);
    this.stopListening?.();
    // By hand, because it may be somewhere else in the page. If not, its animation would hold back what contains the field.
    this.lastOverlay?.remove();
  }

  protected onHostClick(event: MouseEvent) {
    // Choosing an option may take the list out of the page before the click gets here.
    if (this.lastOverlay?.contains(event.target as Node)) return;
    if (this.open()) this.hide();
    else this.show();
    this.focusCombobox();
  }

  protected onKeyDown(event: KeyboardEvent) {
    switch (event.code) {
      case 'ArrowDown': return this.onArrow(event, 1);
      case 'ArrowUp': return this.onArrow(event, -1);
      case 'Home': return this.onEdge(event, 0);
      case 'End': return this.onEdge(event, this.labels().length - 1);
      case 'PageUp': return this.onPage(event, 0);
      case 'PageDown': return this.onPage(event, this.labels().length - 1);
      case 'Enter':
      case 'NumpadEnter':
      case 'Space': return this.onConfirm(event);
      case 'Escape': return this.onEscape(event);
      default: return this.onType(event);
    }
  }

  /** Closes the list from the keyboard, with what has been picked so far. */
  protected accept() {
    this.hide();
  }

  /** Where to start looking for the text that the user types. */
  protected searchStart(): number {
    return 0;
  }

  protected activate(index: number) {
    this.activeIndex.set(Math.min(Math.max(index, 0), this.labels().length - 1));
  }

  protected show(step: 1 | -1 = 1) {
    if (this.open()) return;
    this.activeIndex.set(this.initialIndex(step));
    this.minWidth.set(this.host.offsetWidth);
    this.open.set(true);
    // Render now: the list has to be measured, and then placed, before it is painted.
    this.changeDetector.detectChanges();
    this.lastOverlay = this.overlay()?.nativeElement;
    if (this.lastOverlay) this.position.set(this.place(this.lastOverlay));
    this.changeDetector.detectChanges();
    this.revealOption(this.activeIndex());
    this.stopListening = listenOverlayClose(this.host, () => this.hide());
  }

  protected hide() {
    this.open.set(false);
    this.position.set(null);
    this.activeIndex.set(NO_OPTION);
    this.typed = '';
    this.stopListening?.();
    this.stopListening = null;
  }

  protected place(overlay: HTMLElement): OverlayPosition {
    const { top, left } = this.host.getBoundingClientRect();
    const anchor = { top, left, width: this.host.offsetWidth, height: this.host.offsetHeight };
    const { clientWidth: width, clientHeight: height } = this.host.ownerDocument.documentElement;
    return overlayPosition(anchor, { width: overlay.offsetWidth, height: overlay.offsetHeight }, { width, height });
  }

  protected focusCombobox() {
    this.combobox().nativeElement.focus({ preventScroll: true });
  }

  private onArrow(event: KeyboardEvent, step: 1 | -1) {
    if (!this.open()) this.show(step);
    else if (event.altKey && step === -1) this.accept();
    else this.moveTo(this.activeIndex() + step);
    consume(event);
  }

  private onEdge(event: KeyboardEvent, index: number) {
    this.show();
    this.moveTo(index);
    event.preventDefault();
  }

  /** These keys only scroll the list, whatever the active option is. */
  private onPage(event: KeyboardEvent, index: number) {
    this.revealOption(index);
    event.preventDefault();
  }

  private onConfirm(event: KeyboardEvent) {
    if (!this.open()) {
      this.show();
      consume(event);
      return;
    }
    this.confirm(event);
    event.preventDefault();
  }

  private onEscape(event: KeyboardEvent) {
    if (!this.open()) return;
    this.hide();
    consume(event);
  }

  /** Activates the option that starts with the text typed so far, which starts over after a pause. */
  private onType(event: KeyboardEvent) {
    if (event.key.length !== 1 || event.metaKey || event.ctrlKey || event.altKey) return;
    this.show();
    this.typed += event.key;
    const match = findByPrefix(this.labels(), this.typed, this.searchStart());
    if (match !== NO_OPTION) this.moveTo(match);
    clearTimeout(this.typeaheadTimer);
    this.typeaheadTimer = setTimeout(() => { this.typed = ''; }, TYPEAHEAD_RESET_MS);
    event.preventDefault();
  }

  private moveTo(index: number) {
    this.activate(index);
    this.revealOption(this.activeIndex());
  }

  private revealOption(index: number) {
    const scroller = this.scroller()?.nativeElement;
    const option = scroller?.querySelector<HTMLElement>(`#${this.id}_${index}`);
    if (scroller && option) reveal(scroller, option);
  }
}
