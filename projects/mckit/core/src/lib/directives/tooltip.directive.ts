import {
  afterNextRender, ComponentRef, createComponent, DestroyRef, Directive, ElementRef, EnvironmentInjector, inject, input,
} from '@angular/core';
import { MCTooltipComponent } from '../components/tooltip/tooltip.component';
import { MCTooltipPosition } from '../entities/tooltip-position';

/**
 * Shows a text next to the element while the pointer, or a finger, is on it. It does not name the element for screen
 * readers: a button with just an icon still needs its `aria-label`.
 */
@Directive({ selector: '[mcTooltip]' })
export class MCTooltipDirective {
  /** Without a text there is no tooltip. */
  readonly mcTooltip = input.required<string | null | undefined>();
  /** Side of the element where the tooltip goes. When there is no room, it goes to another one. */
  readonly tooltipPosition = input<MCTooltipPosition>('right');

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const environmentInjector = inject(EnvironmentInjector);
    const controller = new AbortController();
    const { signal } = controller;
    // Kept from the first time on: creating it each time would add and remove its styles, and then the browser goes over
    // the whole page.
    let tooltip: ComponentRef<MCTooltipComponent> | undefined;
    const hide = () => tooltip?.instance.hide();
    const show = () => {
      const text = this.mcTooltip();
      if (!text) return hide();
      tooltip ??= createComponent(MCTooltipComponent, { environmentInjector });
      tooltip.instance.show(host, text, this.tooltipPosition());
    };

    // Out of the zone, so moving the pointer over a table does not make the application check for changes.
    afterNextRender(() => {
      ['mouseenter', 'touchstart'].forEach(type => host.addEventListener(type, show, { signal, passive: true }));
      ['mouseleave', 'touchend', 'touchcancel', 'click'].forEach(type => host.addEventListener(type, hide, { signal }));
    });
    inject(DestroyRef).onDestroy(() => {
      controller.abort();
      hide();
      tooltip?.destroy();
    });
  }
}
