import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCDatePickerComponent } from '../components/date-picker/date-picker.component';
import { MCMultiSelectComponent } from '../components/multi-select/multi-select.component';
import { MCSelectComponent } from '../components/select/select.component';

@Component({
  imports: [MCSelectComponent, MCMultiSelectComponent, MCDatePickerComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: '@import "./input-text.css"; @import "./ifta-label.css";',
  template: `
    <div id="own" class="mc-ifta-label">
      <input type="text" id="name" class="mc-input-text mc-input-text-ifta" />
      <label for="name">Name</label>
    </div>
    <div id="area" class="mc-ifta-label"><textarea></textarea><label>Area</label></div>
    <div id="select" class="mc-ifta-label"><mc-select inputId="option" [options]="['One']" /><label for="option">Option</label></div>
    <div id="multi" class="mc-ifta-label"><mc-multi-select inputId="options" [options]="['One']" /><label for="options">Options</label></div>
    <div id="date" class="mc-ifta-label"><mc-date-picker inputId="day" /><label for="day">Date</label></div>`
})
class IftaLabelPage {}

describe('ifta-label.css', () => {
  const [normal, focused, invalid] = ['rgb(100, 116, 139)', 'rgb(5, 150, 105)', 'rgb(220, 38, 38)'];
  let fixture: ComponentFixture<IftaLabelPage>;
  let page: HTMLElement;

  const find = <T extends HTMLElement>(selector: string): T => page.querySelector<T>(selector)!;
  const color = (id: string): string => getComputedStyle(find(`#${id} > label`)).color;

  beforeEach(() => {
    fixture = TestBed.createComponent(IftaLabelPage);
    page = fixture.nativeElement;
    page.style.cssText = 'color-scheme: light; --p-iftalabel-transition-duration: 0s;';
    fixture.detectChanges();
  });

  it('should put the label inside of the top of the field, without taking its clicks', () => {
    const { position, top, left, fontSize, fontWeight, lineHeight, pointerEvents } = getComputedStyle(find('#own > label'));

    expect([position, top, left, fontSize, fontWeight, lineHeight, pointerEvents]).toEqual(['absolute', '6px', '10px', '10px', '400', '10px', 'none']);
    expect(getComputedStyle(find('#own')).position).toBe('relative');
    expect(color('own')).toBe(normal);

    page.dir = 'rtl';
    expect(getComputedStyle(find('#own > label')).right).toBe('10px');
  });

  it('should leave room for the label in the selects and in the date', () => {
    ['#option', '#options', '#day'].forEach((selector) => {
      const { paddingTop, paddingBottom } = getComputedStyle(find(selector));
      expect([paddingTop, paddingBottom]).withContext(selector).toEqual(['18px', '6px']);
    });
  });

  it('should show the focus in the label, in all the fields', () => {
    find('#name').focus();
    expect([color('own'), color('area'), color('date')]).toEqual([focused, normal, normal]);

    find('#area textarea').focus();
    expect([color('own'), color('area'), color('date')]).toEqual([normal, focused, normal]);

    find('#day').focus();
    expect([color('own'), color('area'), color('date')]).toEqual([normal, normal, focused]);

    find('#option').focus();
    expect([color('select'), color('date')]).toEqual([focused, normal]);
    find('#option').setAttribute('aria-expanded', 'true');
    find('#option').blur();
    expect(color('select')).withContext('open').toBe(focused);

    find('#options').focus();
    expect([color('multi'), color('date')]).toEqual([focused, normal]);

    find('#day').setAttribute('aria-expanded', 'true');
    find('#options').blur();
    expect(color('date')).withContext('open').toBe(focused);
  });

  it('should show the error in the label, unless the field has the focus', () => {
    find('#name').setAttribute('aria-invalid', 'true');
    find('#day').setAttribute('aria-invalid', 'true');
    expect([color('own'), color('area'), color('date')]).toEqual([invalid, normal, invalid]);

    find('#name').focus();
    expect(color('own')).toBe(focused);
  });

  it('should have the colors of the dark mode', () => {
    page.style.colorScheme = 'dark';
    expect(color('own')).toBe('rgb(161, 161, 170)');

    find('#name').setAttribute('aria-invalid', 'true');
    expect(color('own')).toBe('rgb(248, 113, 113)');
    find('#name').focus();
    expect(color('own')).toBe('rgb(52, 211, 153)');
  });

  it('should follow the general variables of the theme, and the ones of the label over them', () => {
    page.style.cssText += '--p-form-field-float-label-color: rgb(1, 1, 1); --p-form-field-padding-x: 20px;';
    expect([color('own'), getComputedStyle(find('#own > label')).left]).toEqual(['rgb(1, 1, 1)', '20px']);

    page.style.cssText += `--p-iftalabel-color: rgb(2, 2, 2); --p-iftalabel-position-x: 5px; --p-iftalabel-focus-color: rgb(3, 3, 3);
      --p-iftalabel-input-padding-top: 30px;`;
    expect([color('own'), getComputedStyle(find('#own > label')).left]).toEqual(['rgb(2, 2, 2)', '5px']);
    expect(getComputedStyle(find('#day')).paddingTop).toBe('30px');
    expect(getComputedStyle(find('#option')).paddingTop).toBe('30px');
    find('#name').focus();
    expect(color('own')).toBe('rgb(3, 3, 3)');
  });
});
