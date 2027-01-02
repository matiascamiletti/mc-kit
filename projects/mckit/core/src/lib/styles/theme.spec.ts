import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  encapsulation: ViewEncapsulation.None,
  styleUrl: '../../../theme.css',
  template: ''
})
class ThemePage {}

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: '@import "./button.css"; @source inline("mc-button mc-button-primary mc-button-secondary");',
  template: `
    <button type="button" class="mc-button mc-button-primary">Save</button>
    <button type="button" class="mc-button mc-button-secondary">Cancel</button>`
})
class ButtonsPage {}

describe('theme.css', () => {
  let theme: ComponentFixture<ThemePage>;
  let controls: HTMLElement;
  const root = document.documentElement;

  const themeRules = (): CSSStyleRule[] => Array.from(document.styleSheets)
    .flatMap(sheet => Array.from(sheet.cssRules))
    .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule && [':root', '.dark'].includes(rule.selectorText) && rule.style.length > 0);
  const colorOf = (value: string): string => {
    controls.style.color = value;
    return getComputedStyle(controls).color;
  };
  const look = (): string[] => Array.from(controls.querySelectorAll('button'), element => {
    const { color, backgroundColor, borderTopColor, borderRadius, padding, fontSize, fontWeight } = getComputedStyle(element);
    return [color, backgroundColor, borderTopColor, borderRadius, padding, fontSize, fontWeight].join(' ');
  });

  beforeEach(() => {
    theme = TestBed.createComponent(ThemePage);
    controls = TestBed.createComponent(ButtonsPage).nativeElement;
    controls.style.transition = 'none';
    controls.querySelectorAll<HTMLElement>('button').forEach(element => element.style.transition = 'none');
  });

  afterEach(() => {
    root.classList.remove('dark');
    root.removeAttribute('style');
  });

  it('should have a value for each variable that its own variables use', () => {
    const text = themeRules().map(rule => rule.cssText).join('\n');
    const defined = new Set(Array.from(text.matchAll(/(--p-[\w-]+):/g), match => match[1]));
    const used = Array.from(text.matchAll(/var\((--p-[\w-]+)/g), match => match[1]);
    expect(defined.size).toBeGreaterThan(400);
    expect(used.filter(name => !defined.has(name))).toEqual([]);
  });

  it('should follow the dark class', () => {
    expect([colorOf('var(--p-primary-color)'), colorOf('var(--p-content-background)'), colorOf('var(--p-text-color)')])
      .toEqual(['rgb(16, 185, 129)', 'rgb(255, 255, 255)', 'rgb(51, 65, 85)']);
    root.classList.add('dark');
    expect([colorOf('var(--p-primary-color)'), colorOf('var(--p-content-background)'), colorOf('var(--p-text-color)')])
      .toEqual(['rgb(52, 211, 153)', 'rgb(24, 24, 27)', 'rgb(255, 255, 255)']);
  });

  it('should give the icons their size', () => {
    const icon = controls.appendChild(document.createElement('i'));
    icon.className = 'pi';
    root.style.setProperty('--p-icon-size', '21px');
    expect(getComputedStyle(icon).fontSize).toBe('21px');
  });

  it('should change everything that uses the main color along with its palette', () => {
    root.style.setProperty('--p-primary-500', 'rgb(1, 2, 3)');
    expect([colorOf('var(--p-primary-color)'), colorOf('var(--p-focus-ring-color)'), colorOf('var(--p-form-field-focus-border-color)')])
      .toEqual(Array(3).fill('rgb(1, 2, 3)'));
    expect(getComputedStyle(controls.querySelector('button')!).backgroundColor).toBe('rgb(1, 2, 3)');
  });

  ['light', 'dark'].forEach(mode => {
    it(`should give the components the look that they have without it, in ${mode} mode`, () => {
      root.classList.toggle('dark', mode === 'dark');
      const withTheme = look();
      expect(withTheme[0]).toContain(mode === 'dark' ? 'rgb(52, 211, 153)' : 'rgb(16, 185, 129)');

      theme.destroy();
      expect(themeRules()).toEqual([]);
      root.style.colorScheme = mode;
      expect(look()).toEqual(withTheme);
    });
  });
});
