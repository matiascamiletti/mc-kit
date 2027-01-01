import {
  afterRenderEffect, ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, ElementRef, inject, input, signal, viewChild,
} from '@angular/core';
import { onOverlayDismiss } from '../../helpers/overlay-dismiss.helper';
import { overlayPlacement } from '../../helpers/overlay-placement.helper';
import { zIndexAbove } from '../../helpers/z-index.helper';

/** The lists of the PrimeNG fields that are in the popover start at 1001. */
const MIN_Z_INDEX = 1000;
/** What the panel takes to open. */
const OPENING_MS = 300;

/**
 * A panel that floats next to the element that opens it. It goes in the body, so nothing cuts it off, and it closes on
 * Escape, on clicks outside, when the window is resized and when a scroll moves that element away from it.
 */
@Component({
  selector: 'mc-popover',
  templateUrl: './popover.component.html',
  styleUrl: './popover.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MCPopoverComponent {
  /** Name of the panel for screen readers. */
  readonly ariaLabel = input<string>();

  /** The element that the panel is next to, while it is open. */
  protected readonly target = signal<HTMLElement | undefined>(undefined);
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');

  constructor() {
    const changeDetector = inject(ChangeDetectorRef);
    let panel: HTMLElement | undefined;
    afterRenderEffect(onCleanup => {
      const target = this.target();
      panel = this.panel()?.nativeElement;
      if (!target || !panel) return;
      panel.style.zIndex = String(zIndexAbove(target, MIN_Z_INDEX));
      target.ownerDocument.body.append(panel);
      this.place(panel, target);
      // Some contents, like the scroller of PrimeNG, wait for the next check to see that they are in the page.
      changeDetector.markForCheck();

      const controller = new AbortController();
      const stopFollowing = this.followSize(panel, target);
      onCleanup(() => {
        controller.abort();
        stopFollowing();
      });
      onOverlayDismiss(target, panel, () => this.hide(), controller.signal);
    });
    // Angular only removes what is still where the component is.
    inject(DestroyRef).onDestroy(() => panel?.remove());
  }

  /** Opens the panel next to the element of the event, or closes it if it is already there. */
  toggle(event: Event): void {
    const target = event.currentTarget ?? event.target;
    if (!(target instanceof HTMLElement)) return;
    if (target === this.target()) this.hide();
    else this.target.set(target);
  }

  hide(): void {
    const target = this.target();
    // The focus would be lost with the panel.
    if (this.panel()?.nativeElement.contains(target?.ownerDocument.activeElement ?? null)) target?.focus({ preventScroll: true });
    this.target.set(undefined);
  }

  /** Places the panel again when its size changes. Returns the function that stops it. */
  private followSize(panel: HTMLElement, target: HTMLElement): () => void {
    // The tests of an application may run without a real browser.
    if (typeof ResizeObserver === 'undefined') return () => undefined;
    const openedAt = performance.now();
    const observer = new ResizeObserver(() => {
      // Once it is open, a panel that is below just grows down: going above would take it away from the pointer.
      const isOpening = performance.now() - openedAt < OPENING_MS;
      if (isOpening || !panel.hasAttribute('data-bottom')) this.place(panel, target);
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }

  private place(panel: HTMLElement, target: HTMLElement): void {
    const { documentElement } = target.ownerDocument;
    const host = target.getBoundingClientRect();
    const viewport = { width: documentElement.clientWidth, height: documentElement.clientHeight };
    const gutter = parseFloat(getComputedStyle(panel).marginTop);
    const size = { width: panel.offsetWidth, height: panel.offsetHeight, gutter };
    const { side, left, top } = overlayPlacement(host, size, viewport);
    panel.style.left = `${left + documentElement.scrollLeft}px`;
    panel.style.top = `${top - gutter + documentElement.scrollTop}px`;
    panel.style.setProperty('--mc-popover-arrow-left', `${Math.max(0, host.left - left)}px`);
    panel.toggleAttribute('data-bottom', side === 'bottom');
    panel.toggleAttribute('data-top', side === 'top');
  }
}
