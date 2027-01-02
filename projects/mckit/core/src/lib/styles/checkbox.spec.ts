import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

@Component({
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: '@import "./checkbox.css";',
  template: `
    <div style="display: flex; width: 60px">
      <input type="checkbox" id="check" class="mc-checkbox" [formControl]="control" />
      <label for="check" style="white-space: nowrap">A label that does not fit in its row</label>
    </div>
    <input type="checkbox" id="checked" class="mc-checkbox" checked />
    <input type="checkbox" id="invalid" class="mc-checkbox" aria-invalid="true" />
    <input type="checkbox" id="disabled" class="mc-checkbox" checked disabled />`
})
class CheckboxPage {
  readonly control = new FormControl(false);
}

describe('checkbox.css', () => {
  let fixture: ComponentFixture<CheckboxPage>;
  let page: HTMLElement;

  const input = (id: string): HTMLInputElement => page.querySelector(`#${id}`)!;
  const styles = (id: string, ...names: string[]): string[] => {
    const computed = getComputedStyle(input(id));
    return names.map((name) => computed.getPropertyValue(name));
  };
  const tick = (id: string): CSSStyleDeclaration => getComputedStyle(input(id), '::before');

  beforeEach(() => {
    fixture = TestBed.createComponent(CheckboxPage);
    page = fixture.nativeElement;
    page.style.cssText = '--p-form-field-transition-duration: 0s;';
    fixture.detectChanges();
  });

  it('should have the colors of each state, in light and dark mode', () => {
    const look = ['background-color', 'border-top-color'];

    expect(styles('check', ...look)).toEqual(['rgb(255, 255, 255)', 'rgb(203, 213, 225)']);
    expect(styles('checked', ...look, 'color')).toEqual(['rgb(16, 185, 129)', 'rgb(16, 185, 129)', 'rgb(255, 255, 255)']);
    expect(styles('invalid', 'border-top-color')).toEqual(['rgb(248, 113, 113)']);
    expect(styles('disabled', ...look, 'color')).toEqual(['rgb(226, 232, 240)', 'rgb(203, 213, 225)', 'rgb(100, 116, 139)']);

    page.style.colorScheme = 'dark';
    expect(styles('check', ...look)).toEqual(['rgb(9, 9, 11)', 'rgb(82, 82, 91)']);
    expect(styles('checked', ...look, 'color')).toEqual(['rgb(52, 211, 153)', 'rgb(52, 211, 153)', 'rgb(24, 24, 27)']);
    expect(styles('disabled', ...look, 'color')).toEqual(['rgb(63, 63, 70)', 'rgb(82, 82, 91)', 'rgb(161, 161, 170)']);
  });

  it('should show the tick only when it is checked', () => {
    expect(tick('check').content).toBe('none');
    expect([tick('checked').width, tick('checked').backgroundColor]).toEqual(['12px', 'rgb(255, 255, 255)']);

    input('check').click();
    expect(tick('check').content).toBe('""');
  });

  it('should keep its size next to a long label and with the CSS of the application for its fields', () => {
    const css = document.createElement('style');
    css.textContent = '.my-form input { width: 100%; height: 40px; padding: 10px; }';
    page.classList.add('my-form');
    page.append(css);

    const { width, height } = input('check').getBoundingClientRect();
    expect([width, height]).toEqual([18, 18]);
    expect(styles('check', 'padding', 'margin')).toEqual(['0px', '0px']);
  });

  it('should follow the general variables of the theme, and the ones of the checkbox over them', () => {
    page.style.cssText += '--p-form-field-background: rgb(1, 1, 1); --p-primary-color: rgb(2, 2, 2);';
    expect(styles('check', 'background-color')).toEqual(['rgb(1, 1, 1)']);
    expect(styles('checked', 'background-color')).toEqual(['rgb(2, 2, 2)']);

    page.style.cssText += '--p-checkbox-background: rgb(3, 3, 3); --p-checkbox-checked-background: rgb(4, 4, 4); --p-checkbox-width: 30px;';
    expect(styles('check', 'background-color', 'width')).toEqual(['rgb(3, 3, 3)', '30px']);
    expect(styles('checked', 'background-color')).toEqual(['rgb(4, 4, 4)']);
  });

  it('should work with reactive forms and with its label', () => {
    const { control } = fixture.componentInstance;

    page.querySelector('label')!.click();
    expect(control.value).toBeTrue();

    control.setValue(false);
    expect(input('check').checked).toBeFalse();

    control.disable();
    input('check').click();
    expect([input('check').disabled, control.value]).toEqual([true, false]);
  });
});
