import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MCColorPickerComponent } from './color-picker.component';

@Component({
  imports: [MCColorPickerComponent, ReactiveFormsModule, FormsModule],
  template: `
    <div (keydown)="keys.push($event.key)">
      <label for="color">Color</label>
      <mc-color-picker inputId="color" [formControl]="control" />
      <mc-color-picker class="other" [(ngModel)]="other" [disabled]="disabled()" />
    </div>`,
  // It is measured without waiting for the panel to open, or for the color to change.
  styles: '::ng-deep .mc-color-picker-panel { animation: none !important; } ::ng-deep .mc-color-picker-preview { transition: none !important; }',
})
class TestColorPickerHostComponent {
  readonly control = new FormControl<unknown>('#336699');
  readonly other = signal<unknown>(undefined);
  readonly disabled = signal(false);
  readonly keys: string[] = [];
}

describe('MCColorPickerComponent', () => {
  let fixture: ComponentFixture<TestColorPickerHostComponent>;
  let host: TestColorPickerHostComponent;
  let element: HTMLElement;
  let field: HTMLButtonElement;

  const panel = () => document.querySelector<HTMLElement>('body > .mc-color-picker-panel');
  const inPanel = (selector: string) => panel()!.querySelector<HTMLElement>(selector)!;
  const shade = () => inPanel('.mc-color-picker-shade');
  const shadeHandle = () => inPanel('.mc-color-picker-shade-handle');
  const hue = () => inPanel('.mc-color-picker-hue');
  const hueHandle = () => inPanel('.mc-color-picker-hue-handle');
  const background = (target: HTMLElement) => getComputedStyle(target).backgroundColor;
  const set = (value: unknown) => {
    host.control.setValue(value);
    fixture.detectChanges();
  };
  const open = () => {
    field.focus();
    field.click();
    fixture.detectChanges();
  };
  const press = (key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    document.activeElement!.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  const point = (type: string, area: HTMLElement, x: number, y: number, init: PointerEventInit = {}) => {
    const { left, top } = area.getBoundingClientRect();
    area.dispatchEvent(new PointerEvent(type, { clientX: left + x, clientY: top + y, pointerId: 1, isPrimary: true, bubbles: true, cancelable: true, ...init }));
    fixture.detectChanges();
  };
  /** The browser only captures real pointers. */
  const captureIn = (area: HTMLElement) => {
    let isCaptured = false;
    spyOn(area, 'setPointerCapture').and.callFake(() => { isCaptured = true; });
    spyOn(area, 'hasPointerCapture').and.callFake(() => isCaptured);
    return () => { isCaptured = false; };
  };

  beforeEach(async () => {
    fixture = TestBed.createComponent(TestColorPickerHostComponent);
    host = fixture.componentInstance;
    element = fixture.nativeElement;
    element.style.cssText = 'position: fixed; top: 50px; left: 20px; color-scheme: light;';
    // As in an application, where the view changes before the panel is placed.
    fixture.autoDetectChanges();
    await fixture.whenStable();
    field = element.querySelector('#color')!;
  });

  describe('value', () => {
    it('should show the color of the form, and keep the value as it is', () => {
      expect(background(field)).toBe('rgb(51, 102, 153)');
      for (const value of ['22AA55', '#2A5', '#22aa55']) {
        set(value);
        expect(background(field)).toBe('rgb(34, 170, 85)');
        open();
        press('Escape');
        expect(host.control.value).toBe(value);
      }
      expect(host.control.dirty).toBeFalse();
    });

    it('should show red without a color, and leave the form empty', () => {
      for (const value of [null, '', undefined]) {
        set(value);
        open();
        expect(background(field)).toBe('rgb(255, 0, 0)');
        press('Escape');
        expect(host.control.value).toBe(value);
      }
    });

    it('should show black with what is not a color', () => {
      set('nothing');
      expect(background(field)).toBe('rgb(0, 0, 0)');
    });

    it('should work with ngModel', () => {
      element.querySelector<HTMLButtonElement>('.other button')!.click();
      fixture.detectChanges();
      press('ArrowLeft');
      expect(host.other()).toBe('#ff0303');
    });
  });

  describe('pointer', () => {
    it('should choose the saturation and the brightness, and follow the pointer until it goes up', () => {
      set('#ff0000');
      open();
      const release = captureIn(shade());
      point('pointermove', shade(), 20, 20);
      expect(host.control.value).toBe('#ff0000');
      point('pointerdown', shade(), 75, 75);
      expect(host.control.value).toBe('#804040');
      expect(document.activeElement).toBe(shadeHandle());
      point('pointermove', shade(), 500, -500);
      expect(host.control.value).toBe('#ff0000');
      point('pointermove', shade(), -500, 500);
      expect(host.control.value).toBe('#000000');
      release();
      point('pointermove', shade(), 75, 75);
      expect(host.control.value).toBe('#000000');
      expect(host.control.dirty).toBeTrue();
    });

    it('should choose the hue', () => {
      set('#ff0000');
      open();
      captureIn(hue());
      point('pointerdown', hue(), 5, 75);
      expect([host.control.value, background(field), background(shade())]).toEqual(['#00ffff', 'rgb(0, 255, 255)', 'rgb(0, 255, 255)']);
      point('pointermove', hue(), 5, -90);
      expect(host.control.value).toBe('#ff0000');
      expect(hueHandle().offsetTop + 5).toBe(0);
    });

    it('should only follow the main button', () => {
      open();
      captureIn(shade());
      point('pointerdown', shade(), 10, 10, { button: 2 });
      point('pointerdown', shade(), 10, 10, { isPrimary: false });
      expect(host.control.value).toBe('#336699');
    });

    it('should keep the hue while the color is gray or black', () => {
      set('#0000ff');
      open();
      captureIn(shade());
      point('pointerdown', shade(), 0, 150);
      expect(host.control.value).toBe('#000000');
      // As an application that saves and writes the form again.
      set(host.control.value);
      point('pointermove', shade(), 150, 0);
      expect(host.control.value).toBe('#0000ff');
    });
  });

  describe('keyboard', () => {
    it('should take the focus to the panel, and back to the field', () => {
      open();
      expect(document.activeElement).toBe(shadeHandle());
      press('Tab');
      expect(document.activeElement).toBe(hueHandle());
      press('Tab');
      expect(document.activeElement).toBe(shadeHandle());
      press('Tab', { shiftKey: true });
      expect(document.activeElement).toBe(hueHandle());
      press('Escape');
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(field);
      press('ArrowDown');
      expect(document.activeElement).toBe(shadeHandle());
      press('Enter');
      expect(document.activeElement).toBe(field);
      // What is around, like a dialog, does not get the keys of the panel.
      expect(host.keys).toEqual(['ArrowDown']);
    });

    it('should change the saturation and the brightness', () => {
      set('#804040');
      open();
      const values = [['ArrowRight'], ['ArrowLeft'], ['ArrowUp'], ['ArrowDown'], ['PageUp'], ['PageDown'], ['End'], ['Home']].map(([key]) => {
        expect(press(key).defaultPrevented).toBeTrue();
        return shadeHandle().getAttribute('aria-valuetext');
      });
      expect(values).toEqual([
        'Saturation 51%, brightness 50%, #803f3f', 'Saturation 50%, brightness 50%, #804040',
        'Saturation 50%, brightness 51%, #824141', 'Saturation 50%, brightness 50%, #804040',
        'Saturation 50%, brightness 60%, #994d4d', 'Saturation 50%, brightness 50%, #804040',
        'Saturation 100%, brightness 50%, #800000', 'Saturation 0%, brightness 50%, #808080',
      ]);
      press('ArrowRight', { shiftKey: true });
      expect(shadeHandle().getAttribute('aria-valuenow')).toBe('10');
      expect(press('a').defaultPrevented).toBeFalse();
    });

    it('should change the hue, without going out of its ends', () => {
      set('#ff0000');
      open();
      press('Tab');
      const now = (key: string, init?: KeyboardEventInit) => {
        press(key, init);
        return [hueHandle().getAttribute('aria-valuenow'), host.control.value];
      };
      expect(now('ArrowDown')).toEqual(['0', '#ff0000']);
      expect(now('ArrowUp')).toEqual(['1', '#ff0400']);
      expect(now('ArrowRight', { shiftKey: true })[0]).toBe('11');
      expect(now('PageUp')[0]).toBe('21');
      expect(now('PageDown')[0]).toBe('11');
      expect(now('ArrowLeft')[0]).toBe('10');
      expect(now('End')).toEqual(['360', '#ff0000']);
      expect(now('PageUp')[0]).toBe('360');
      expect(now('Home')[0]).toBe('0');
    });
  });

  describe('panel', () => {
    it('should open and close with the field, below it', () => {
      open();
      expect(field.getAttribute('aria-expanded')).toBe('true');
      expect(field.getAttribute('aria-controls')).toBe(panel()!.id);
      expect([panel()!.offsetWidth, panel()!.offsetHeight]).toEqual([193, 166]);
      expect(panel()!.getBoundingClientRect().top).toBeGreaterThanOrEqual(field.getBoundingClientRect().bottom);
      field.click();
      fixture.detectChanges();
      expect(panel()).toBeNull();
      expect(field.getAttribute('aria-expanded')).toBe('false');
    });

    it('should close with a click outside, and mark the control as touched only then', () => {
      open();
      expect(host.control.touched).toBeFalse();
      document.body.click();
      fixture.detectChanges();
      expect(panel()).toBeNull();
      expect(host.control.touched).toBeTrue();
    });

    it('should go away with the component', () => {
      open();
      fixture.destroy();
      expect(panel()).toBeNull();
    });
  });

  it('should not open when it is disabled', () => {
    host.control.disable();
    host.disabled.set(true);
    fixture.detectChanges();
    for (const button of Array.from(element.querySelectorAll<HTMLButtonElement>('button'))) {
      expect(button.disabled).toBeTrue();
      button.click();
    }
    fixture.detectChanges();
    expect(panel()).toBeNull();
  });

  it('should have a name', () => {
    expect(field.labels![0].textContent).toBe('Color');
    expect(field.hasAttribute('aria-label')).toBeFalse();
    expect(element.querySelector('.other button')!.getAttribute('aria-label')).toBe('Choose color');
  });
});
