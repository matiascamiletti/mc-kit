import { ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { MCTooltipPosition } from '../../entities/tooltip-position';
import { tooltipPlacement } from '../../helpers/tooltip-placement.helper';
import { zIndexAbove } from '../../helpers/z-index.helper';

const MIN_Z_INDEX = 1102;
const SIDES: readonly MCTooltipPosition[] = ['right', 'left', 'top', 'bottom'];

/** Where the element is in the page. It does not change when the page is scrolled, unless the element is fixed. */
function positionInPage(element: Element): { readonly left: number; readonly top: number } {
  const { left, top } = element.getBoundingClientRect();
  const { scrollLeft, scrollTop } = element.ownerDocument.documentElement;
  return { left: left + scrollLeft, top: top + scrollTop };
}

/**
 * The tooltip of an element, shown by `MCTooltipDirective`. It is filled in by hand, without bindings, so moving the
 * pointer over a table does not make the application check for changes.
 */
@Component({
  selector: 'mc-tooltip',
  templateUrl: './tooltip.component.html',
  styleUrl: './tooltip.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MCTooltipComponent {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly tooltip = viewChild.required<ElementRef<HTMLElement>>('tooltip');
  private readonly text = viewChild.required<ElementRef<HTMLElement>>('text');
  private readonly arrow = viewChild.required<ElementRef<HTMLElement>>('arrow');
  /** Of what is listened to while the tooltip is shown. */
  private controller = new AbortController();

  /** Shows the text next to `host`. It may go away by itself before `hide` is called. */
  show(host: HTMLElement, text: string, position: MCTooltipPosition): void {
    this.hide();
    this.text().nativeElement.textContent = text;
    this.place(host, position);
    this.controller = new AbortController();
    this.hideWithPage(host, this.controller.signal);
  }

  hide(): void {
    this.controller.abort();
    this.element.remove();
  }

  private place(host: HTMLElement, position: MCTooltipPosition): void {
    const { body, documentElement } = host.ownerDocument;
    const { nativeElement: tooltip } = this.tooltip();
    const { nativeElement: arrow } = this.arrow();
    // Before the tooltip is in the page, because where it was the last time it could add scrollbars.
    const hostRect = host.getBoundingClientRect();
    const viewport = { width: documentElement.clientWidth, height: documentElement.clientHeight };
    tooltip.style.zIndex = String(zIndexAbove(host, MIN_Z_INDEX));

    body.append(this.element);
    // Its margin is the space of the arrow, whose own size is rounded by the browser.
    const gutter = parseFloat(getComputedStyle(tooltip).marginLeft);
    const size = { width: tooltip.offsetWidth, height: tooltip.offsetHeight, gutter };
    const { side, left, top, arrowLeft } = tooltipPlacement(hostRect, size, viewport, position);
    tooltip.style.left = `${left - gutter + documentElement.scrollLeft}px`;
    tooltip.style.top = `${top - gutter + documentElement.scrollTop}px`;
    SIDES.forEach(name => arrow.toggleAttribute(`data-${name}`, name === side));
    arrow.style.left = side === 'top' || side === 'bottom' ? `${arrowLeft}px` : '';
  }

  /** The tooltip belongs to the page, so it goes away when a scroll moves its host to another place of the page. */
  private hideWithPage(host: HTMLElement, signal: AbortSignal): void {
    const document = host.ownerDocument;
    const { left, top } = positionInPage(host);
    document.addEventListener('keydown', event => {
      if (event.code === 'Escape') this.hide();
    }, { signal });
    document.addEventListener('scroll', () => {
      const now = positionInPage(host);
      // Less than a pixel is just rounding.
      if (Math.hypot(now.left - left, now.top - top) > 1) this.hide();
    }, { signal, capture: true });
    document.defaultView?.addEventListener('resize', () => this.hide(), { signal });
  }
}
