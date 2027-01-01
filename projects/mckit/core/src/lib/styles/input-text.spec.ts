import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: '@import "./input-text.css";',
  template: `
    <input type="text" id="field" class="mc-input-text" placeholder="Name" />
    <input type="text" id="invalid" class="mc-input-text" placeholder="Name" aria-invalid="true" />
    <input type="text" id="disabled" class="mc-input-text" disabled />
    <input type="text" id="ifta" class="mc-input-text mc-input-text-ifta" /><label for="ifta">Name</label>
    <input type="text" id="icon" class="mc-input-text mc-input-text-icon" />`
})
class InputTextPage {}

/** A test cannot move the mouse, so here `.hover` does the same as `:hover`. */
const turnHoverIntoClass = (rules: CSSRuleList): void => Array.from(rules).forEach((rule) => {
  if (rule instanceof CSSStyleRule) {
    rule.selectorText = rule.selectorText.replace(/:hover/g, '.hover');
  }
  if ('cssRules' in rule) {
    turnHoverIntoClass(rule.cssRules as CSSRuleList);
  }
});

describe('input-text.css', () => {
  let fixture: ComponentFixture<InputTextPage>;
  let page: HTMLElement;
  let ofTheApplication: HTMLStyleElement;

  const field = (id: string): HTMLInputElement => page.querySelector(`#${id}`)!;
  const styles = (id: string, ...names: string[]): string[] => names.map((name) => getComputedStyle(field(id)).getPropertyValue(name));
  const placeholder = (id: string): string => getComputedStyle(field(id), '::placeholder').color;
  const hoverBorder = (id: string): string => {
    field(id).classList.add('hover');
    const [color] = styles(id, 'border-top-color');
    field(id).classList.remove('hover');
    return color;
  };
  const focusBorder = (id: string): string => {
    field(id).focus();
    return styles(id, 'border-top-color')[0];
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(InputTextPage);
    page = fixture.nativeElement;
    page.style.setProperty('--p-inputtext-transition-duration', '0s');
    fixture.detectChanges();
    Array.from(document.styleSheets).forEach(({ cssRules }) => turnHoverIntoClass(cssRules));
    ofTheApplication = document.head.appendChild(document.createElement('style'));
  });

  afterEach(() => ofTheApplication.remove());

  it('should have the size and the font of the default theme, without the base styles of Tailwind', () => {
    page.style.cssText += 'font: italic 700 30px/2 monospace;';

    expect(styles('field', 'padding', 'border-radius', 'border-top-width', 'box-sizing', 'appearance')).toEqual(['6px 10px', '6px', '1px', 'border-box', 'none']);
    expect(styles('field', 'font-family', 'font-size', 'font-weight', 'line-height')).toEqual(['monospace', '14px', '400', '28px']);
    expect(styles('field', 'box-shadow')).toEqual(['rgba(18, 18, 23, 0.05) 0px 1px 2px 0px']);
  });

  it('should have the colors of each state, in light mode', () => {
    expect([...styles('field', 'background-color', 'color', 'border-top-color'), placeholder('field')])
      .toEqual(['rgb(255, 255, 255)', 'rgb(51, 65, 85)', 'rgb(203, 213, 225)', 'rgb(100, 116, 139)']);
    expect([hoverBorder('field'), focusBorder('field')]).toEqual(['rgb(148, 163, 184)', 'rgb(16, 185, 129)']);
    expect(styles('field', 'box-shadow')).toEqual(['none']);
    expect([...styles('invalid', 'border-top-color'), placeholder('invalid')]).toEqual(['rgb(248, 113, 113)', 'rgb(220, 38, 38)']);
    expect(styles('disabled', 'background-color', 'color', 'opacity')).toEqual(['rgb(226, 232, 240)', 'rgb(100, 116, 139)', '1']);
  });

  it('should have the colors of each state, in dark mode', () => {
    page.style.colorScheme = 'dark';

    expect([...styles('field', 'background-color', 'color', 'border-top-color'), placeholder('field')])
      .toEqual(['rgb(9, 9, 11)', 'rgb(255, 255, 255)', 'rgb(82, 82, 91)', 'rgb(161, 161, 170)']);
    expect([hoverBorder('field'), focusBorder('field')]).toEqual(['rgb(113, 113, 122)', 'rgb(52, 211, 153)']);
    expect([...styles('invalid', 'border-top-color'), placeholder('invalid')]).toEqual(['rgb(252, 165, 165)', 'rgb(248, 113, 113)']);
    expect(styles('disabled', 'background-color', 'color')).toEqual(['rgb(63, 63, 70)', 'rgb(161, 161, 170)']);
  });

  it('should show the focus over the error, and not react to the mouse while it is disabled', () => {
    expect(focusBorder('invalid')).toBe('rgb(16, 185, 129)');
    expect(hoverBorder('disabled')).toBe('rgb(203, 213, 225)');
  });

  it('should follow the theme of the application, in general and just for the text fields', () => {
    page.style.cssText += '--p-form-field-background: rgb(1, 1, 1); --p-form-field-invalid-border-color: rgb(2, 2, 2); --p-form-field-padding-x: 20px;';
    expect(styles('field', 'background-color', 'padding-left')).toEqual(['rgb(1, 1, 1)', '20px']);
    expect(styles('invalid', 'border-top-color')).toEqual(['rgb(2, 2, 2)']);

    page.style.cssText += `--p-inputtext-background: rgb(3, 3, 3); --p-inputtext-invalid-border-color: rgb(4, 4, 4); --p-inputtext-padding-x: 5px;
      --p-inputtext-focus-ring-width: 3px; --p-inputtext-focus-ring-style: solid; --p-inputtext-focus-ring-color: rgb(5, 5, 5);`;
    expect(styles('field', 'background-color', 'padding-left')).toEqual(['rgb(3, 3, 3)', '5px']);
    expect(styles('invalid', 'border-top-color')).toEqual(['rgb(4, 4, 4)']);
    field('field').focus();
    expect(styles('field', 'outline-width', 'outline-style', 'outline-color')).toEqual(['3px', 'solid', 'rgb(5, 5, 5)']);
  });

  it('should leave room for the label or the icon', () => {
    expect(styles('ifta', 'padding')).toEqual(['18px 10px 6px']);
    expect(styles('icon', 'padding')).toEqual(['6px 10px 6px 34px']);

    page.dir = 'rtl';
    expect(styles('icon', 'padding-left', 'padding-right')).toEqual(['10px', '34px']);

    page.style.cssText += '--p-iftalabel-input-padding-top: 30px; --p-iftalabel-input-padding-bottom: 2px; --p-icon-size: 20px;';
    expect(styles('ifta', 'padding-top', 'padding-bottom')).toEqual(['30px', '2px']);
    expect(styles('icon', 'padding-right')).toEqual(['40px']);
  });

  it('should show the error in the label too, unless the field has the focus', () => {
    // What PrimeNG gives to the label.
    page.classList.add('p-iftalabel');
    ofTheApplication.textContent = '.p-iftalabel label { color: rgb(1, 1, 1); } .p-iftalabel:has(input:focus) label { color: rgb(2, 2, 2); }';
    const label = (): string => getComputedStyle(page.querySelector('label')!).color;
    expect(label()).toBe('rgb(1, 1, 1)');

    field('ifta').setAttribute('aria-invalid', 'true');
    expect(label()).toBe('rgb(220, 38, 38)');

    field('ifta').focus();
    expect(label()).toBe('rgb(2, 2, 2)');
  });

  it('should let the CSS of the application change it', () => {
    ofTheApplication.textContent = 'input { font-family: monospace; background: red; } .mc-input-text { border-radius: 0; }';

    expect(styles('field', 'font-family', 'background-color', 'border-radius')).toEqual(['monospace', 'rgb(255, 255, 255)', '0px']);
  });
});
