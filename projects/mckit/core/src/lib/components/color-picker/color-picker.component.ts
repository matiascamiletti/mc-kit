import { afterNextRender, ChangeDetectionStrategy, Component, computed, inject, Injector, signal } from '@angular/core';
import { hexToHsb, HsbColor, hsbToHex } from '../../helpers/hsb-color.helper';
import { tabbableElements } from '../../helpers/tabbable.helper';
import { FieldPanelBase } from '../field-panel/field-panel-base';

/** What the panel shows when the form has no color. */
const DEFAULT_COLOR = '#ff0000';
const MAX_HUE = 360;
/** How much the arrows move, and how much with Shift or with Page Up and Page Down. */
const STEP = 1;
const BIG_STEP = 10;

let lastId = 0;

/**
 * A color for Angular forms, which is chosen in a panel. The form gets it as `#rrggbb`. The panel opens with a click and goes
 * in the body, so nothing cuts it off. It has two sliders: one for the saturation and the brightness, and another for the hue.
 */
@Component({
  selector: 'mc-color-picker',
  templateUrl: './color-picker.component.html',
  styleUrl: './color-picker.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'mc-color-picker' },
})
export class MCColorPickerComponent extends FieldPanelBase {
  protected readonly panelId = `mc-color-picker-panel-${++lastId}`;
  /** Apart from the value, because a gray or a black do not keep the hue. */
  protected readonly color = signal<HsbColor>(hexToHsb(DEFAULT_COLOR));
  protected readonly hex = computed(() => hsbToHex(this.color()));
  /** The color of the hue, without white or black. */
  protected readonly pureHex = computed(() => hsbToHex({ hue: this.color().hue, saturation: 100, brightness: 100 }));
  protected readonly shade = computed(() => {
    const { saturation, brightness } = this.color();
    return { saturation: Math.round(saturation), brightness: Math.round(brightness) };
  });
  protected readonly hue = computed(() => Math.round(this.color().hue));

  private readonly injector = inject(Injector);

  override writeValue(value: unknown): void {
    super.writeValue(value);
    // The form may give back the color that was just chosen.
    if (value !== this.hex()) this.color.set(hexToHsb(value || DEFAULT_COLOR));
  }

  protected override panelContent(): unknown {
    // The panel always has the same size.
    return undefined;
  }

  protected toggle(): void {
    if (this.isOpen()) this.close();
    else this.open();
  }

  protected onFieldKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown') return;
    event.preventDefault();
    if (!this.isOpen()) this.open();
  }

  protected onPanelKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' || event.key === 'Enter') this.close();
    else if (event.key === 'Tab') this.moveFocus(event.target, event.shiftKey ? -1 : 1);
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  protected onShadeKeydown(event: KeyboardEvent): void {
    const { saturation, brightness } = this.shade();
    const step = event.shiftKey ? BIG_STEP : STEP;
    switch (event.key) {
      case 'ArrowLeft':
        return this.chooseWithKey(event, { saturation: saturation - step });
      case 'ArrowRight':
        return this.chooseWithKey(event, { saturation: saturation + step });
      case 'ArrowDown':
        return this.chooseWithKey(event, { brightness: brightness - step });
      case 'ArrowUp':
        return this.chooseWithKey(event, { brightness: brightness + step });
      case 'PageDown':
        return this.chooseWithKey(event, { brightness: brightness - BIG_STEP });
      case 'PageUp':
        return this.chooseWithKey(event, { brightness: brightness + BIG_STEP });
      case 'Home':
        return this.chooseWithKey(event, { saturation: 0 });
      case 'End':
        return this.chooseWithKey(event, { saturation: 100 });
    }
  }

  protected onHueKeydown(event: KeyboardEvent): void {
    const hue = this.hue();
    const step = event.shiftKey ? BIG_STEP : STEP;
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowDown':
        return this.chooseWithKey(event, { hue: hue - step });
      case 'ArrowRight':
      case 'ArrowUp':
        return this.chooseWithKey(event, { hue: hue + step });
      case 'PageDown':
        return this.chooseWithKey(event, { hue: hue - BIG_STEP });
      case 'PageUp':
        return this.chooseWithKey(event, { hue: hue + BIG_STEP });
      case 'Home':
        return this.chooseWithKey(event, { hue: 0 });
      case 'End':
        return this.chooseWithKey(event, { hue: MAX_HUE });
    }
  }

  protected onShadePointer(event: PointerEvent, area: HTMLElement, handle: HTMLElement): void {
    if (!this.isDragging(event, area, handle)) return;
    const { left, top, width, height } = area.getBoundingClientRect();
    this.choose({
      saturation: Math.floor(100 * limit(event.clientX - left, width) / width),
      brightness: Math.floor(100 * (height - limit(event.clientY - top, height)) / height),
    });
  }

  protected onHuePointer(event: PointerEvent, area: HTMLElement, handle: HTMLElement): void {
    if (!this.isDragging(event, area, handle)) return;
    const { top, height } = area.getBoundingClientRect();
    this.choose({ hue: Math.floor(MAX_HUE * (height - limit(event.clientY - top, height)) / height) });
  }

  /** From when the pointer goes down in the area until it goes up, also out of the area. */
  private isDragging(event: PointerEvent, area: HTMLElement, handle: HTMLElement): boolean {
    if (event.type !== 'pointerdown') return area.hasPointerCapture(event.pointerId);
    if (event.button !== 0 || !event.isPrimary) return false;
    area.setPointerCapture(event.pointerId);
    handle.focus({ preventScroll: true });
    return true;
  }

  private open(): void {
    this.isOpen.set(true);
    // When it is in the page.
    afterNextRender(() => this.moveFocus(null, 1), { injector: this.injector });
  }

  private chooseWithKey(event: Event, change: Partial<HsbColor>): void {
    event.preventDefault();
    this.choose(change);
  }

  private choose(change: Partial<HsbColor>): void {
    const { hue, saturation, brightness } = { ...this.color(), ...change };
    this.color.set({ hue: limit(hue, MAX_HUE), saturation: limit(saturation, 100), brightness: limit(brightness, 100) });
    this.value.set(this.hex());
    this.notifyChange(this.hex());
  }

  /** The focus goes around the panel. */
  private moveFocus(from: EventTarget | null, step: 1 | -1): void {
    const panel = this.panel()?.nativeElement;
    if (!panel) return;
    const stops = tabbableElements(panel);
    stops.at((stops.findIndex(stop => stop === from) + step) % stops.length)?.focus({ preventScroll: true });
  }
}

function limit(value: number, max: number): number {
  return Math.min(max, Math.max(0, value));
}
