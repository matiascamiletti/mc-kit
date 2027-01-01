import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: '@import "./textarea.css";',
  template: `
    <textarea id="area" class="mc-input-text mc-textarea"></textarea>
    <textarea id="invalid" class="mc-input-text mc-textarea" aria-invalid="true"></textarea>
    <textarea id="disabled" class="mc-input-text mc-textarea" disabled></textarea>
    <textarea id="ifta" class="mc-input-text mc-textarea mc-input-text-ifta"></textarea>
    <input type="text" id="field" class="mc-input-text" />`
})
class TextareaPage {}

describe('textarea.css', () => {
  let fixture: ComponentFixture<TextareaPage>;
  let page: HTMLElement;

  const styles = (id: string, ...names: string[]): string[] => {
    const computed = getComputedStyle(page.querySelector(`#${id}`)!);
    return names.map((name) => computed.getPropertyValue(name));
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(TextareaPage);
    page = fixture.nativeElement;
    page.style.cssText = '--p-form-field-transition-duration: 0s;';
    fixture.detectChanges();
  });

  it('should look like the text field, in light and dark mode', () => {
    const look = ['padding', 'border', 'border-radius', 'background-color', 'color', 'box-shadow', 'font-size', 'font-weight', 'box-sizing'];

    expect(styles('area', 'padding', 'background-color', 'border-top-color')).toEqual(['6px 10px', 'rgb(255, 255, 255)', 'rgb(203, 213, 225)']);
    expect(styles('area', ...look)).toEqual(styles('field', ...look));
    expect(styles('invalid', 'border-top-color')).toEqual(['rgb(248, 113, 113)']);
    expect(styles('disabled', 'background-color', 'color')).toEqual(['rgb(226, 232, 240)', 'rgb(100, 116, 139)']);
    expect(styles('ifta', 'padding')).toEqual(['18px 10px 6px']);

    page.style.colorScheme = 'dark';
    expect(styles('area', 'background-color', 'border-top-color')).toEqual(['rgb(9, 9, 11)', 'rgb(82, 82, 91)']);
    expect(styles('area', ...look)).toEqual(styles('field', ...look));
  });

  it('should follow the general variables of the theme, and the ones of the text areas over them', () => {
    page.style.cssText += '--p-form-field-background: rgb(1, 1, 1); --p-form-field-padding-x: 20px;';
    expect(styles('area', 'background-color', 'padding-left')).toEqual(['rgb(1, 1, 1)', '20px']);

    page.style.cssText += `--p-textarea-background: rgb(2, 2, 2); --p-textarea-padding-x: 5px; --p-textarea-focus-border-color: rgb(3, 3, 3);
      --p-textarea-invalid-border-color: rgb(4, 4, 4); --p-textarea-disabled-background: rgb(5, 5, 5);`;
    expect(styles('area', 'background-color', 'padding-left')).toEqual(['rgb(2, 2, 2)', '5px']);
    expect(styles('invalid', 'border-top-color')).toEqual(['rgb(4, 4, 4)']);
    expect(styles('disabled', 'background-color')).toEqual(['rgb(5, 5, 5)']);
    page.querySelector<HTMLElement>('#area')!.focus();
    expect(styles('area', 'border-top-color')).toEqual(['rgb(3, 3, 3)']);
  });

  it('should keep its variables apart from the ones of the text field', () => {
    page.style.cssText += '--p-inputtext-background: rgb(1, 1, 1); --p-textarea-color: rgb(2, 2, 2);';

    expect(styles('area', 'background-color', 'color')).toEqual(['rgb(255, 255, 255)', 'rgb(2, 2, 2)']);
    expect(styles('field', 'background-color', 'color')).toEqual(['rgb(1, 1, 1)', 'rgb(51, 65, 85)']);
  });
});
