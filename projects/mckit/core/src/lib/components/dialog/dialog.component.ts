import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect, booleanAttribute, ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, ElementRef, inject, input, model, TemplateRef,
  viewChild,
} from '@angular/core';
import { MCDialogPosition } from '../../entities/dialog-position';
import { lockPageScroll } from '../../helpers/scroll-lock.helper';
import { tabbableElements } from '../../helpers/tabbable.helper';
import { zIndexAbove } from '../../helpers/z-index.helper';

/** The lists of the PrimeNG fields that are in the dialog start at 1001. */
const MIN_Z_INDEX = 1000;

let lastId = 0;

/**
 * A window over the page, which waits behind it until it is closed. It goes in the body, so nothing cuts it off, and the
 * focus stays inside until it goes back to where it was.
 *
 * It is not a native `<dialog>`, because the browser puts those above everything else: the lists that the fields of its
 * content open in the body would be behind it, and nobody could click them.
 */
@Component({
  selector: 'mc-dialog',
  imports: [NgTemplateOutlet],
  templateUrl: './dialog.component.html',
  styleUrl: './dialog.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MCDialogComponent {
  readonly visible = model(false);
  /** Its title. */
  readonly header = input<string>();
  /** Its name for screen readers, when it has no title. */
  readonly ariaLabel = input<string>();
  /** The id of the element that describes it, for screen readers. */
  readonly ariaDescribedby = input<string>();
  /** `alertdialog` when the user has to answer something before going on. */
  readonly panelRole = input<'dialog' | 'alertdialog'>('dialog');
  /** Any CSS width. Without it, the dialog is as wide as its content. */
  readonly width = input<string>();
  readonly position = input<MCDialogPosition>('center');
  /** If the user can close it, with its button or with Escape. */
  readonly closable = input(true, { transform: booleanAttribute });
  /** If a click outside closes it too. */
  readonly dismissableMask = input(false, { transform: booleanAttribute });
  /** What goes below the content and does not scroll with it, like its buttons. */
  readonly footer = input<TemplateRef<unknown>>();
  /** Classes of the dialog, which is in the body. */
  readonly panelClass = input<string>();
  /** Styles of the dialog. */
  readonly panelStyle = input<Record<string, any> | null>();

  protected readonly titleId = `mc-dialog-title-${++lastId}`;
  private readonly mask = viewChild<ElementRef<HTMLElement>>('mask');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly content = viewChild<ElementRef<HTMLElement>>('content');
  private readonly footerBox = viewChild<ElementRef<HTMLElement>>('footerBox');

  constructor() {
    const changeDetector = inject(ChangeDetectorRef);
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let mask: HTMLElement | undefined;
    afterRenderEffect(onCleanup => {
      mask = this.mask()?.nativeElement;
      if (!mask) return;
      onCleanup(this.open(mask, host));
      // Some contents, like the scroller of PrimeNG, wait for the next check to see that they are in the page.
      changeDetector.markForCheck();
    });
    // Angular only removes what is still where the component is.
    inject(DestroyRef).onDestroy(() => mask?.remove());
  }

  close(): void {
    this.visible.set(false);
  }

  protected onMaskPress(event: Event): void {
    if (event.target !== event.currentTarget) return;
    // The focus stays where it is.
    event.preventDefault();
    if (this.closable() && this.dismissableMask()) this.close();
  }

  /** The focus got to one of the two ends of the dialog: it goes to the other one, or comes in if it was outside. */
  protected onEdgeFocus({ relatedTarget }: FocusEvent, edge: 'start' | 'end'): void {
    const wasInside = relatedTarget instanceof Node && !!this.panel()?.nativeElement.contains(relatedTarget);
    this.focusEdge(wasInside === (edge === 'start') ? 'end' : 'start');
  }

  /** Puts the dialog over the page. Returns the function that leaves the page as it was. */
  private open(mask: HTMLElement, host: HTMLElement): () => void {
    const document = mask.ownerDocument;
    const opener = document.activeElement;
    mask.style.zIndex = String(Math.max(zIndexAbove(host, MIN_Z_INDEX), ...otherDialogs(mask).map(zIndexOf)));
    document.body.append(mask);
    const unlockScroll = lockPageScroll(document);
    const controller = new AbortController();
    this.focusWhenStill(controller.signal);
    const onKeydown = (event: KeyboardEvent) => this.onKeydown(event, mask);
    // First in the dialog, so what is under it, like a dialog of PrimeNG, does not get the keys that it uses.
    mask.addEventListener('keydown', onKeydown, { signal: controller.signal });
    // The focus is in the body when the element that had it goes away.
    document.addEventListener('keydown', onKeydown, { signal: controller.signal });

    return () => {
      controller.abort();
      unlockScroll();
      const { activeElement } = document;
      const isFocusLost = !activeElement || activeElement === document.body || mask.contains(activeElement);
      if (isFocusLost && opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }

  private onKeydown(event: KeyboardEvent, mask: HTMLElement): void {
    // What is open inside, like a list, closes first and keeps the key for itself.
    if (event.defaultPrevented || !isOnTop(mask)) return;
    if (event.key === 'Escape' && this.closable()) {
      this.close();
    } else if (event.key === 'Tab' && mask.ownerDocument.activeElement === mask.ownerDocument.body) {
      this.focusEdge(event.shiftKey ? 'end' : 'start');
    } else {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  /** A field can open its list as soon as it gets the focus, and while the dialog grows the list would be out of place. */
  private focusWhenStill(signal: AbortSignal): void {
    const panel = this.panel()?.nativeElement;
    // Unless the content says which element gets it, with `data-autofocus`: that one is ready from the start.
    const chosen = panel?.querySelector<HTMLElement>('[data-autofocus]');
    if (chosen) {
      chosen.focus();
      return;
    }
    // The tests of an application may run without a real browser.
    const animations = panel?.getAnimations?.() ?? [];
    if (!panel || !animations.length) {
      this.focusContent();
      return;
    }
    panel.focus();
    Promise.allSettled(animations.map(({ finished }) => finished)).then(() => {
      if (!signal.aborted && panel.ownerDocument.activeElement === panel) this.focusContent();
    });
  }

  /** The close button only gets the focus first when there is nothing else. */
  private focusContent(): void {
    const [first] = [this.content(), this.footerBox()].flatMap(part => part ? tabbableElements(part.nativeElement) : []);
    if (first) first.focus();
    else this.focusEdge('start');
  }

  private focusEdge(edge: 'start' | 'end'): void {
    const panel = this.panel()?.nativeElement;
    if (panel) (tabbableElements(panel).at(edge === 'start' ? 0 : -1) ?? panel).focus();
  }
}

/** If no other dialog or popover was opened after this one. The ones that are going away no longer count. */
function isOnTop(mask: HTMLElement): boolean {
  return !otherDialogs(mask).some(other => mask.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING
    && getComputedStyle(other).pointerEvents !== 'none');
}

function otherDialogs(mask: HTMLElement): Element[] {
  return Array.from(mask.ownerDocument.querySelectorAll('[role="dialog"], [role="alertdialog"], [aria-modal="true"]')).filter(other => !mask.contains(other));
}

/** The `z-index` of a dialog in the page. With the same one, what was opened later goes above. */
function zIndexOf(dialog: Element): number {
  return zIndexAbove(dialog.firstElementChild ?? dialog, MIN_Z_INDEX) - 1;
}
