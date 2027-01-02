import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, signal, viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { MCDropdownMenuItem } from '../../entities/mc-dropdown-menu-item';
import { onOverlayDismiss } from '../../helpers/overlay-dismiss.helper';
import { placeOverlay } from '../../helpers/overlay-placement.helper';
import { zIndexAbove } from '../../helpers/z-index.helper';

const MIN_Z_INDEX = 1000;
/** Space between the menu and the element that it is next to. */
const GUTTER = 2;
const MIN_WIDTH = '12.5rem';
/** After this pause, what the user types is another word. */
const TYPING_PAUSE_MS = 500;

let lastId = 0;

/**
 * A list of actions that floats next to the button that opens it. It goes in the body, so nothing cuts it off, and it closes
 * when the user chooses an item, on Escape, on Tab, on clicks outside, when the window is resized and when a scroll moves
 * that button away from it.
 */
@Component({
  selector: 'mc-dropdown-menu',
  imports: [NgTemplateOutlet, RouterLink],
  templateUrl: './dropdown-menu.component.html',
  styleUrl: './dropdown-menu.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MCDropdownMenuComponent {
  readonly items = input.required<readonly MCDropdownMenuItem[]>();
  /** Name of the menu for screen readers. */
  readonly ariaLabel = input<string>();
  /** The element that the menu is next to, and at least as wide as. By default, the button that opens it. */
  readonly anchor = input<HTMLElement>();

  /** The `id` of the menu while it is open, for the `aria-controls` of its button. */
  readonly menuId = `mc-dropdown-menu-${++lastId}`;
  readonly isOpen = computed(() => !!this.trigger());

  /** The button that opened the menu, while it is open. */
  protected readonly trigger = signal<HTMLElement | undefined>(undefined);
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private typed = '';
  private typedAt = 0;

  constructor() {
    let panel: HTMLElement | undefined;
    afterRenderEffect(onCleanup => {
      const trigger = this.trigger();
      panel = this.panel()?.nativeElement;
      if (!trigger || !panel) return;
      panel.style.zIndex = String(zIndexAbove(trigger, MIN_Z_INDEX));
      trigger.ownerDocument.body.append(panel);
      panel.focus({ preventScroll: true });

      const controller = new AbortController();
      onCleanup(() => controller.abort());
      onOverlayDismiss(trigger, panel, () => this.hide(), controller.signal);
    });
    // Its size changes with its items.
    afterRenderEffect(() => {
      this.items();
      const trigger = this.trigger();
      const element = this.panel()?.nativeElement;
      if (!trigger || !element) return;
      const anchor = this.anchor() ?? trigger;
      element.style.minWidth = `max(${MIN_WIDTH}, ${anchor.offsetWidth}px)`;
      placeOverlay(element, anchor, GUTTER);
    });
    // Angular only removes what is still where the component is.
    inject(DestroyRef).onDestroy(() => panel?.remove());
  }

  /** Opens the menu next to the element of the event, or closes it if it is already open there. */
  toggle(event: Event): void {
    const trigger = event.currentTarget ?? event.target;
    if (!(trigger instanceof HTMLElement)) return;
    if (trigger === this.trigger()) this.hide();
    else this.trigger.set(trigger);
  }

  hide(): void {
    const trigger = this.trigger();
    // The focus would be lost with the menu.
    if (this.panel()?.nativeElement.contains(trigger?.ownerDocument.activeElement ?? null)) trigger?.focus({ preventScroll: true });
    this.trigger.set(undefined);
  }

  protected choose(originalEvent: Event, item: MCDropdownMenuItem): void {
    // First, because the command may take the focus to another place, like a dialog.
    this.hide();
    item.command?.({ originalEvent, item });
  }

  protected onKeydown(event: KeyboardEvent): void {
    const { key } = event;
    // The focus goes back to the button, and the browser takes it from there to the next element.
    if (key === 'Tab') return this.hide();
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const items = Array.from(this.panel()?.nativeElement.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ?? []);
    const active = items.findIndex(item => item === item.ownerDocument.activeElement);
    const last = items.length - 1;
    let next: number;
    if (key === 'ArrowDown') next = Math.min(active + 1, last);
    else if (key === 'ArrowUp') next = active < 0 ? last : Math.max(active - 1, 0);
    else if (key === 'Home') next = 0;
    else if (key === 'End') next = last;
    else if (key.length === 1 && key !== ' ') next = this.findTyped(key, active, items);
    // The space bar presses a button, but not a link.
    else if (key === ' ' && items[active] instanceof HTMLAnchorElement) {
      event.preventDefault();
      return items[active].click();
    }
    else return;
    event.preventDefault();
    items[next]?.focus();
  }

  /** The item that starts with what is being typed, from the active one on. */
  private findTyped(character: string, active: number, items: HTMLElement[]): number {
    const now = Date.now();
    this.typed = (now - this.typedAt > TYPING_PAUSE_MS ? '' : this.typed) + character.toLocaleLowerCase();
    this.typedAt = now;
    const matches = items.map(({ textContent }) => textContent.trim().toLocaleLowerCase().startsWith(this.typed));
    // The first letter goes to the next item, so typing it again goes through all the ones that start with it.
    const next = matches.indexOf(true, this.typed.length === 1 ? active + 1 : Math.max(active, 0));
    return next < 0 ? matches.indexOf(true) : next;
  }
}
