import { afterNextRender, DestroyRef, Directive, ElementRef, inject, input, Renderer2 } from '@angular/core';
import { zIndexAbove } from '../overlay/z-index';
import { tooltipPlacement, TooltipSide } from './tooltip-placement';

const MIN_Z_INDEX = 1102;

const TOOLTIP = 'pointer-events-none absolute top-0 left-0 w-max px-arrow transition-opacity duration-250 ease-linear motion-safe:starting:opacity-0';
const TEXT = 'relative rounded-tooltip bg-tooltip p-tooltip-padding text-tooltip-size leading-normal font-tooltip text-tooltip-text shadow-tooltip';
/** Triangle made with the only border of an empty box that has a color. */
const ARROW = 'before:absolute before:top-1/2 before:-mt-arrow before:border-y-arrow before:border-transparent';
const ARROW_SIDE: Readonly<Record<TooltipSide, string>> = {
  right: 'before:right-full before:border-r-arrow before:border-r-tooltip',
  left: 'before:left-full before:border-l-arrow before:border-l-tooltip',
};

/**
 * Shows a text next to the element while the pointer, or a finger, is on it. Its Tailwind classes have to be in the
 * stylesheet of the component that uses it.
 */
@Directive({ selector: '[mcTooltip]' })
export class Tooltip {
  readonly text = input.required<string>({ alias: 'mcTooltip' });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const renderer = inject(Renderer2);
    const controller = new AbortController();
    const { signal } = controller;
    let hide = () => {};
    const show = () => {
      hide();
      hide = showTooltip(host, renderer, this.text());
    };

    // Out of the zone, so moving the pointer over a table does not make the application check for changes.
    afterNextRender(() => {
      ['mouseenter', 'touchstart'].forEach(type => host.addEventListener(type, show, { signal, passive: true }));
      ['mouseleave', 'touchend', 'touchcancel', 'click'].forEach(type => host.addEventListener(type, () => hide(), { signal }));
    });
    inject(DestroyRef).onDestroy(() => {
      controller.abort();
      hide();
    });
  }
}

/** Returns the function that hides it, although it also goes away by itself when it would get in the way. */
function showTooltip(host: HTMLElement, renderer: Renderer2, text: string): () => void {
  const { body, defaultView, documentElement } = host.ownerDocument;
  const content = createBox(renderer, text);
  const tooltip = createBox(renderer, content);
  tooltip.className = TOOLTIP;
  content.className = TEXT;
  tooltip.setAttribute('role', 'tooltip');
  body.append(tooltip);

  const { side, left, top } = tooltipPlacement(host.getBoundingClientRect(),
    { width: tooltip.offsetWidth, height: tooltip.offsetHeight },
    { width: documentElement.clientWidth, height: documentElement.clientHeight });
  content.className = `${TEXT} ${ARROW} ${ARROW_SIDE[side]}`;
  tooltip.style.left = `${left + (defaultView?.scrollX ?? 0)}px`;
  tooltip.style.top = `${top + (defaultView?.scrollY ?? 0)}px`;
  tooltip.style.zIndex = String(zIndexAbove(host, MIN_Z_INDEX));

  const controller = new AbortController();
  const hide = () => {
    controller.abort();
    tooltip.remove();
  };
  closeWithPage(host, hide, controller.signal);
  return hide;
}

/** The renderer gives the box the styles of the component that uses the directive. */
function createBox(renderer: Renderer2, content: string | Node): HTMLElement {
  const box: HTMLElement = renderer.createElement('div');
  box.append(content);
  return box;
}

/** The tooltip belongs to the page, so it only follows its host while nothing between them is scrolled. */
function closeWithPage(host: HTMLElement, close: () => void, signal: AbortSignal): void {
  const document = host.ownerDocument;
  document.addEventListener('keydown', event => {
    if (event.code === 'Escape') close();
  }, { signal });
  document.addEventListener('scroll', event => {
    if (event.target !== document && (event.target as Node).contains(host)) close();
  }, { signal, capture: true });
  document.defaultView?.addEventListener('resize', close, { signal });
}
