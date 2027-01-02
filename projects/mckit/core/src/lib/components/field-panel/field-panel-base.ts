import {
  afterRenderEffect, booleanAttribute, computed, DestroyRef, Directive, ElementRef, inject, input, signal, viewChild,
} from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { onOverlayDismiss } from '../../helpers/overlay-dismiss.helper';
import { overlayPlacement } from '../../helpers/overlay-placement.helper';
import { zIndexAbove } from '../../helpers/z-index.helper';

/** Over the dialogs and the popovers, which start at 1000. */
const MIN_Z_INDEX = 1001;
/** Space between the field and its panel. */
const GUTTER = 2;

/** What the fields with a panel share, like a list or a calendar: the value of the form, and the panel in the body. */
@Directive()
export abstract class FieldPanelBase implements ControlValueAccessor {
  readonly placeholder = input<string>();
  /** The `id` of the field, for the `for` of its label. */
  readonly inputId = input<string>();
  /** Name of the field for screen readers, when it has no label. */
  readonly ariaLabel = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });

  /** If a panel that opened above the field stays there when it gets shorter, although then it has room below. */
  protected readonly keepsSide: boolean = false;
  protected readonly isOpen = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.isControlDisabled());
  protected readonly value = signal<unknown>(undefined);
  protected readonly field = viewChild.required<ElementRef<HTMLElement>>('field');
  protected readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  protected notifyChange: (value: unknown) => void = () => undefined;
  protected notifyTouched: () => void = () => undefined;

  private readonly isControlDisabled = signal(false);
  private readonly control = inject(NgControl, { self: true, optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    if (this.control) this.control.valueAccessor = this;
    let panel: HTMLElement | undefined;
    afterRenderEffect(onCleanup => {
      panel = this.panel()?.nativeElement;
      if (!panel) return;
      panel.style.zIndex = String(zIndexAbove(this.host, MIN_Z_INDEX));
      panel.style.minWidth = `${this.host.offsetWidth}px`;
      this.host.ownerDocument.body.append(panel);

      const controller = new AbortController();
      onCleanup(() => controller.abort());
      onOverlayDismiss(this.host, panel, () => this.close(), controller.signal);
    });
    // Its size changes with what it has.
    afterRenderEffect(() => {
      this.panelContent();
      const element = this.panel()?.nativeElement;
      if (element) this.place(element);
    });
    // Angular only removes what is still where the component is.
    inject(DestroyRef).onDestroy(() => panel?.remove());
  }

  protected get isInvalid(): boolean {
    return !!this.control?.invalid && !!this.control.dirty;
  }

  writeValue(value: unknown): void {
    this.value.set(value);
  }

  registerOnChange(notifyChange: (value: unknown) => void): void {
    this.notifyChange = notifyChange;
  }

  registerOnTouched(notifyTouched: () => void): void {
    this.notifyTouched = notifyTouched;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isControlDisabled.set(isDisabled);
  }

  /** Reads the signals with what the panel has: when they change, the panel is placed again. */
  protected abstract panelContent(): unknown;

  protected onBlur(): void {
    if (!this.isOpen()) this.notifyTouched();
  }

  protected close(): void {
    if (!this.isOpen()) return;
    const { activeElement } = this.host.ownerDocument;
    // The focus would be lost with the panel.
    if (this.panel()?.nativeElement.contains(activeElement)) this.focusField();
    this.isOpen.set(false);
    this.notifyTouched();
  }

  protected focusField(): void {
    this.field().nativeElement.focus({ preventScroll: true });
  }

  /** Below the field, or above it when there is no room. */
  private place(panel: HTMLElement): void {
    const { documentElement } = panel.ownerDocument;
    const viewport = { width: documentElement.clientWidth, height: documentElement.clientHeight };
    const size = { width: panel.offsetWidth, height: panel.offsetHeight, gutter: GUTTER };
    const { side, left, top } = overlayPlacement(this.host.getBoundingClientRect(), size, viewport, this.keepsSide && panel.hasAttribute('data-top'));
    panel.style.left = `${left + documentElement.scrollLeft}px`;
    panel.style.top = `${top + documentElement.scrollTop}px`;
    panel.toggleAttribute('data-top', side === 'top');
  }
}
