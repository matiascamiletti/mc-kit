import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: '@import "./icon-field.css"; @import "./input-text.css";',
  template: `
    <div class="mc-icon-field">
      <span class="mc-icon-field-icon" aria-hidden="true" style="width: 14px; height: 14px"></span>
      <input type="text" class="mc-input-text mc-input-text-icon" />
    </div>`
})
class IconFieldPage {}

describe('icon-field.css', () => {
  let fixture: ComponentFixture<IconFieldPage>;
  let page: HTMLElement;

  const icon = (): HTMLElement => page.querySelector('.mc-icon-field-icon')!;
  const input = (): HTMLInputElement => page.querySelector('input')!;
  const color = (): string => getComputedStyle(icon()).color;

  beforeEach(() => {
    fixture = TestBed.createComponent(IconFieldPage);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('should put the icon at the start of the field, centered and before the text', () => {
    const [iconBox, field] = [icon().getBoundingClientRect(), input().getBoundingClientRect()];

    expect(iconBox.left - field.left).toBeCloseTo(10, 0);
    expect(iconBox.right).toBeLessThan(field.left + parseFloat(getComputedStyle(input()).paddingLeft));
    expect(Math.abs((iconBox.top + iconBox.bottom) / 2 - (field.top + field.bottom) / 2)).toBeLessThan(2);
  });

  it('should put the icon on the right when the page reads from right to left', () => {
    page.dir = 'rtl';
    const [iconBox, field] = [icon().getBoundingClientRect(), input().getBoundingClientRect()];

    expect(field.right - iconBox.right).toBeCloseTo(10, 0);
    expect(iconBox.left).toBeGreaterThan(field.right - parseFloat(getComputedStyle(input()).paddingRight));
  });

  it('should have the color of the default theme, in light and dark mode', () => {
    expect(color()).toBe('rgb(148, 163, 184)');

    page.style.colorScheme = 'dark';
    expect(color()).toBe('rgb(161, 161, 170)');
  });

  it('should follow the theme of the application, in general and just for the icon', () => {
    page.style.cssText += '--p-form-field-icon-color: rgb(1, 1, 1); --p-form-field-padding-x: 20px; --p-icon-size: 20px;';
    const { left, marginTop } = getComputedStyle(icon());
    expect([color(), left, marginTop]).toEqual(['rgb(1, 1, 1)', '20px', '-10px']);

    page.style.cssText += '--p-iconfield-icon-color: rgb(2, 2, 2);';
    expect(color()).toBe('rgb(2, 2, 2)');
  });

  it('should let a click on the icon reach the field', () => {
    icon().scrollIntoView();
    const { left, top, width, height } = icon().getBoundingClientRect();

    expect(document.elementFromPoint(left + width / 2, top + height / 2)).toBe(input());
  });
});
