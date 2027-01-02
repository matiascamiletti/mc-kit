import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

/** Background, border and text of each kind of button: at rest, under the mouse and pressed. And its ring when the keyboard focuses it. */
type Looks = Readonly<Record<string, readonly string[]>>;

/** The colors when the application has no theme: the ones of Aura. */
const LIGHT: Looks = {
  'primary': ['#10b981 #10b981 #ffffff', '#059669 #059669 #ffffff', '#047857 #047857 #ffffff', '#10b981'],
  'secondary': ['#f1f5f9 #f1f5f9 #475569', '#e2e8f0 #e2e8f0 #334155', '#cbd5e1 #cbd5e1 #1e293b', '#475569'],
  'success': ['#22c55e #22c55e #ffffff', '#16a34a #16a34a #ffffff', '#15803d #15803d #ffffff', '#22c55e'],
  'info': ['#0ea5e9 #0ea5e9 #ffffff', '#0284c7 #0284c7 #ffffff', '#0369a1 #0369a1 #ffffff', '#0ea5e9'],
  'danger': ['#ef4444 #ef4444 #ffffff', '#dc2626 #dc2626 #ffffff', '#b91c1c #b91c1c #ffffff', '#ef4444'],
  'outlined-primary': ['none #a7f3d0 #10b981', '#ecfdf5 #a7f3d0 #10b981', '#d1fae5 #a7f3d0 #10b981', '#10b981'],
  'outlined-secondary': ['none #e2e8f0 #64748b', '#f8fafc #e2e8f0 #64748b', '#f1f5f9 #e2e8f0 #64748b', '#475569'],
  'outlined-success': ['none #bbf7d0 #22c55e', '#f0fdf4 #bbf7d0 #22c55e', '#dcfce7 #bbf7d0 #22c55e', '#22c55e'],
  'outlined-danger': ['none #fecaca #ef4444', '#fef2f2 #fecaca #ef4444', '#fee2e2 #fecaca #ef4444', '#ef4444'],
  'text-primary': ['none none #10b981', '#ecfdf5 none #10b981', '#d1fae5 none #10b981', '#10b981'],
  'text-secondary': ['none none #64748b', '#f8fafc none #64748b', '#f1f5f9 none #64748b', '#475569'],
  'text-info': ['none none #0ea5e9', '#f0f9ff none #0ea5e9', '#e0f2fe none #0ea5e9', '#0ea5e9'],
  'text-warn': ['none none #f97316', '#fff7ed none #f97316', '#ffedd5 none #f97316', '#f97316'],
  'text-danger': ['none none #ef4444', '#fef2f2 none #ef4444', '#fee2e2 none #ef4444', '#ef4444'],
  'text-contrast': ['none none #020617', '#f8fafc none #020617', '#f1f5f9 none #020617', '#020617'],
  'link': ['none none #10b981', 'none none #10b981', 'none none #10b981', '#10b981']
};

const DARK: Looks = {
  'primary': ['#34d399 #34d399 #18181b', '#6ee7b7 #6ee7b7 #18181b', '#a7f3d0 #a7f3d0 #18181b', '#34d399'],
  'secondary': ['#27272a #27272a #d4d4d8', '#3f3f46 #3f3f46 #e4e4e7', '#52525b #52525b #f4f4f5', '#d4d4d8'],
  'success': ['#4ade80 #4ade80 #052e16', '#86efac #86efac #052e16', '#bbf7d0 #bbf7d0 #052e16', '#4ade80'],
  'info': ['#38bdf8 #38bdf8 #082f49', '#7dd3fc #7dd3fc #082f49', '#bae6fd #bae6fd #082f49', '#38bdf8'],
  'danger': ['#f87171 #f87171 #450a0a', '#fca5a5 #fca5a5 #450a0a', '#fecaca #fecaca #450a0a', '#f87171'],
  'outlined-primary': ['none #047857 #34d399', '#34d399/4 #047857 #34d399', '#34d399/16 #047857 #34d399', '#34d399'],
  'outlined-secondary': ['none #3f3f46 #a1a1aa', '#ffffff/4 #3f3f46 #a1a1aa', '#ffffff/16 #3f3f46 #a1a1aa', '#d4d4d8'],
  'outlined-success': ['none #15803d #4ade80', '#4ade80/4 #15803d #4ade80', '#4ade80/16 #15803d #4ade80', '#4ade80'],
  'outlined-danger': ['none #b91c1c #f87171', '#f87171/4 #b91c1c #f87171', '#f87171/16 #b91c1c #f87171', '#f87171'],
  'text-primary': ['none none #34d399', '#34d399/4 none #34d399', '#34d399/16 none #34d399', '#34d399'],
  'text-secondary': ['none none #a1a1aa', '#27272a none #a1a1aa', '#3f3f46 none #a1a1aa', '#d4d4d8'],
  'text-info': ['none none #38bdf8', '#38bdf8/4 none #38bdf8', '#38bdf8/16 none #38bdf8', '#38bdf8'],
  'text-warn': ['none none #fb923c', '#fb923c/4 none #fb923c', '#fb923c/16 none #fb923c', '#fb923c'],
  'text-danger': ['none none #f87171', '#f87171/4 none #f87171', '#f87171/16 none #f87171', '#f87171'],
  'text-contrast': ['none none #ffffff', '#27272a none #ffffff', '#3f3f46 none #ffffff', '#ffffff'],
  'link': ['none none #34d399', 'none none #34d399', 'none none #34d399', '#34d399']
};

const filled = (name: string): string[] => [
  `${name}-background ${name}-border-color ${name}-color`,
  `${name}-hover-background ${name}-hover-border-color ${name}-hover-color`,
  `${name}-active-background ${name}-active-border-color ${name}-active-color`,
  `${name}-focus-ring-color`
];
const outlined = (name: string): string[] => [
  `none outlined-${name}-border-color outlined-${name}-color`,
  `outlined-${name}-hover-background outlined-${name}-border-color outlined-${name}-color`,
  `outlined-${name}-active-background outlined-${name}-border-color outlined-${name}-color`,
  `${name}-focus-ring-color`
];
const text = (name: string): string[] => [
  `none none text-${name}-color`,
  `text-${name}-hover-background none text-${name}-color`,
  `text-${name}-active-background none text-${name}-color`,
  `${name}-focus-ring-color`
];

/** The variable of the theme, without `--p-button-`, that gives each color. */
const VARIABLES: Looks = {
  'primary': filled('primary'),
  'secondary': filled('secondary'),
  'success': filled('success'),
  'info': filled('info'),
  'danger': filled('danger'),
  'outlined-primary': outlined('primary'),
  'outlined-secondary': outlined('secondary'),
  'outlined-success': outlined('success'),
  'outlined-danger': outlined('danger'),
  'text-primary': text('primary'),
  'text-secondary': text('secondary'),
  'text-info': text('info'),
  'text-warn': text('warn'),
  'text-danger': text('danger'),
  'text-contrast': text('contrast'),
  'link': ['none none link-color', 'none none link-hover-color', 'none none link-active-color', 'primary-focus-ring-color']
};

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    @import "./button.css";
    @source inline("mc-button mc-button-{primary,secondary,success,info,danger,outlined-primary,outlined-secondary,outlined-success,outlined-danger}");
    @source inline("mc-button-{text-primary,text-secondary,text-info,text-warn,text-danger,text-contrast,link,icon,icon-right}");
  `,
  template: `
    @for (look of looks; track look) { <button type="button" [class]="'look mc-button mc-button-' + look">Button</button> }
    <button type="button" id="next" class="mc-button mc-button-primary"><span class="mc-button-icon-right"></span>Next</button>
    <button type="button" id="add" class="mc-button mc-button-link"><span class="mc-button-icon"></span><span class="mc-button-label">Add</span></button>`
})
class ButtonsPage {
  readonly looks = Object.keys(LIGHT);
}

/** `#10b981`, `#10b981/4` when its opacity is 4 %, or `none`. */
const hexadecimal = (color: string): string => {
  const [red, green, blue, opacity = 1] = color.match(/[\d.]+/g)!.map(Number);
  const scale = color.startsWith('color(') ? 255 : 1;
  const digits = [red, green, blue].map((value) => Math.round(value * scale).toString(16).padStart(2, '0')).join('');
  return opacity === 0 ? 'none' : `#${digits}${opacity < 1 ? `/${Math.round(opacity * 100)}` : ''}`;
};

/** A test cannot move the mouse, so here `.hover` and `.active` do the same as `:hover` and `:active`. */
const turnStatesIntoClasses = (rules: CSSRuleList): void => Array.from(rules).forEach((rule) => {
  if (rule instanceof CSSStyleRule) {
    rule.selectorText = rule.selectorText.replace(/:(hover|active)/g, '.$1');
  }
  if ('cssRules' in rule) {
    turnStatesIntoClasses(rule.cssRules as CSSRuleList);
  }
});

describe('button.css', () => {
  let fixture: ComponentFixture<ButtonsPage>;

  /** The colors of all the looks, each one with the name that `toName` gives it. */
  const looks = (toName: (color: string) => string): Looks => {
    const buttons = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button.look'));
    const colors = (button: HTMLButtonElement, state: string): string => {
      button.classList.add(state);
      const { backgroundColor, borderTopColor, color } = getComputedStyle(button);
      const names = [backgroundColor, borderTopColor, color].map(toName).join(' ');
      button.classList.remove(state);
      return names;
    };
    const ring = (button: HTMLButtonElement): string => {
      button.focus({ focusVisible: true } as FocusOptions);
      return toName(getComputedStyle(button).outlineColor);
    };
    return Object.fromEntries(buttons.map((button, index) => [
      fixture.componentInstance.looks[index], [...['rest', 'hover', 'active'].map((state) => colors(button, state)), ring(button)]
    ]));
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(ButtonsPage);
    fixture.nativeElement.style.cssText = '--p-button-transition-duration: 0s;';
    fixture.detectChanges();
    Array.from(document.styleSheets).forEach(({ cssRules }) => turnStatesIntoClasses(cssRules));
  });

  it('should have the colors of the default theme', () => {
    expect(looks(hexadecimal)).toEqual(LIGHT);

    fixture.nativeElement.style.colorScheme = 'dark';
    expect(looks(hexadecimal)).toEqual(DARK);
  });

  it('should take each color from the theme of the application', () => {
    const names = [...new Set(Object.values(VARIABLES).flat().flatMap((colors) => colors.split(' ')))];
    names.forEach((name, index) => fixture.nativeElement.style.setProperty(`--p-button-${name}`, `rgb(0, 0, ${index + 1})`));
    const toName = (color: string): string => names[Number(color.match(/\d+/g)![2]) - 1] ?? 'none';

    expect(looks(toName)).toEqual(VARIABLES);
  });

  /** The backgrounds of the outlined danger look, under the mouse and pressed. */
  const dangerBackgrounds = (): string[] => {
    const danger: HTMLButtonElement = fixture.nativeElement.querySelector('.look.mc-button-outlined-danger');
    return ['hover', 'active'].map((state) => {
      danger.classList.add(state);
      const background = hexadecimal(getComputedStyle(danger).backgroundColor);
      danger.classList.remove(state);
      return background;
    });
  };

  it('should leave the outlined danger look without a background under the mouse when the theme gives it colors but not that one, as the Lara preset does', () => {
    expect(dangerBackgrounds()).toEqual(['#fef2f2', '#fee2e2']);

    // PrimeNG publishes the colors of all its buttons together: the one of this border and the one of the main button are two of them.
    fixture.nativeElement.style.setProperty('--p-button-primary-background', 'rgb(16, 185, 129)');
    fixture.nativeElement.style.setProperty('--p-button-outlined-danger-border-color', 'rgb(254, 202, 202)');
    expect(dangerBackgrounds()).toEqual(['none', 'none']);

    fixture.nativeElement.style.setProperty('--p-button-outlined-danger-hover-background', 'rgb(1, 2, 3)');
    fixture.nativeElement.style.setProperty('--p-button-outlined-danger-active-background', 'rgb(4, 5, 6)');
    expect(dangerBackgrounds()).toEqual(['#010203', '#040506']);
  });

  it('should keep the backgrounds of the outlined danger look when an application sets by hand only one of the colors of the theme', () => {
    ['--p-button-outlined-danger-border-color', '--p-button-primary-background'].forEach((name) => {
      fixture.nativeElement.style.setProperty(name, 'rgb(7, 8, 9)');
      expect(dangerBackgrounds()).withContext(name).toEqual(['#fef2f2', '#fee2e2']);
      fixture.nativeElement.style.removeProperty(name);
    });
  });

  it('should show the focus of the keyboard as a Material preset does, with the rule of the README', () => {
    const ofTheReadme = document.head.appendChild(document.createElement('style'));
    ofTheReadme.textContent = `button.mc-button:focus-visible {
      background: var(--mc-button-active-background, color-mix(in srgb, var(--p-primary-color), transparent 84%));
      border-color: var(--mc-button-focus-border-color, var(--mc-button-active-border-color, var(--mc-button-border-color, transparent)));
    }`;
    const names = [...new Set(Object.values(VARIABLES).flat().flatMap((colors) => colors.split(' ')))];
    names.forEach((name, index) => fixture.nativeElement.style.setProperty(`--p-button-${name}`, `rgb(0, 0, ${index + 1})`));
    fixture.nativeElement.style.setProperty('--p-primary-color', 'rgb(0, 0, 200)');
    const toName = (color: string): string => color.includes('/') ? 'primary 16%' : names[Number(color.match(/\d+/g)![2]) - 1] ?? 'none';
    const focused = Object.fromEntries(Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button.look')).map((button, index) => {
      button.focus({ focusVisible: true } as FocusOptions);
      const { backgroundColor, borderTopColor } = getComputedStyle(button);
      return [fixture.componentInstance.looks[index], [backgroundColor, borderTopColor].map(toName).join(' ')];
    }));
    ofTheReadme.remove();

    expect(focused).toEqual({
      'primary': 'primary-active-background primary-active-border-color',
      'secondary': 'secondary-active-background secondary-active-border-color',
      'success': 'success-active-background success-active-border-color',
      'info': 'info-active-background info-active-border-color',
      'danger': 'danger-active-background danger-active-border-color',
      'outlined-primary': 'outlined-primary-active-background primary-active-border-color',
      'outlined-secondary': 'outlined-secondary-active-background outlined-secondary-border-color',
      'outlined-success': 'outlined-success-active-background success-active-border-color',
      'outlined-danger': 'outlined-danger-active-background danger-active-border-color',
      'text-primary': 'text-primary-active-background none',
      'text-secondary': 'text-secondary-active-background none',
      'text-info': 'text-info-active-background none',
      'text-warn': 'text-warn-active-background none',
      'text-danger': 'text-danger-active-background none',
      'text-contrast': 'text-contrast-active-background none',
      'link': 'primary 16% none'
    });
  });

  it('should take the shadow of the ring from the theme: the one of each kind of button or, without it, the one of the whole theme', () => {
    const buttons = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button.look'));
    const kinds = ['primary', 'secondary', 'success', 'info', 'warn', 'danger', 'contrast'];
    const kindOf = (look: string): string => look === 'link' ? 'primary' : look.split('-').at(-1)!;
    const shadows = (): Record<string, string> => Object.fromEntries(buttons.map((button, index) => {
      button.focus({ focusVisible: true } as FocusOptions);
      return [fixture.componentInstance.looks[index], getComputedStyle(button).boxShadow];
    }));
    const all = (shadow: string): Record<string, string> => Object.fromEntries(fixture.componentInstance.looks.map((look) => [look, shadow]));

    expect(shadows()).toEqual(all('none'));

    fixture.nativeElement.style.setProperty('--p-focus-ring-shadow', '0 0 0 9px rgb(0, 0, 99)');
    expect(shadows()).toEqual(all('rgb(0, 0, 99) 0px 0px 0px 9px'));

    kinds.forEach((kind, index) => fixture.nativeElement.style.setProperty(`--p-button-${kind}-focus-ring-shadow`, `0 0 0 ${index + 1}px rgb(0, 0, 0)`));
    expect(shadows()).toEqual(Object.fromEntries(fixture.componentInstance.looks.map((look) => [
      look, `rgb(0, 0, 0) 0px 0px 0px ${kinds.indexOf(kindOf(look)) + 1}px`
    ])));
  });

  it('should not react to the mouse while they are disabled', () => {
    fixture.nativeElement.querySelectorAll('button').forEach((button: HTMLButtonElement) => (button.disabled = true));

    Object.entries(looks(hexadecimal)).forEach(([look, [rest, hover, active]]) => {
      expect([hover, active]).withContext(look).toEqual([rest, rest]);
    });
  });

  it('should keep the text color of the outlined and text looks that are not primary, and the background of the text ones, when CSS of one class changes them', () => {
    const ofTheApplication = document.head.appendChild(document.createElement('style'));
    ofTheApplication.textContent = '.one-class { background-color: rgb(1, 2, 3); color: rgb(1, 2, 3); }';
    const buttons = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button.look'));
    buttons.forEach((button) => button.classList.add('one-class'));
    const keeping = (property: 'backgroundColor' | 'color'): string[] => fixture.componentInstance.looks
      .filter((_, index) => getComputedStyle(buttons[index])[property] !== 'rgb(1, 2, 3)');
    const [text, background] = [keeping('color'), keeping('backgroundColor')];
    ofTheApplication.remove();

    expect(text).toEqual(['outlined-secondary', 'outlined-success', 'outlined-danger', 'text-secondary', 'text-info', 'text-warn', 'text-danger', 'text-contrast']);
    expect(background).toEqual(['text-secondary', 'text-info', 'text-warn', 'text-danger', 'text-contrast']);
  });

  it('should underline a link under the mouse, and only its text when it has an icon too', () => {
    const plain: HTMLButtonElement = fixture.nativeElement.querySelector('.look.mc-button-link');
    const withIcon: HTMLButtonElement = fixture.nativeElement.querySelector('#add');
    const lines = (): string[] => [plain, withIcon, withIcon.querySelector('.mc-button-label')!].map((element) => getComputedStyle(element).textDecorationLine);
    expect(lines()).toEqual(['none', 'none', 'none']);

    [plain, withIcon].forEach((button) => button.classList.add('hover'));
    expect(lines()).toEqual(['underline', 'none', 'underline']);

    [plain, withIcon].forEach((button) => (button.disabled = true));
    expect(lines()).toEqual(['none', 'none', 'none']);
  });

  it('should keep each icon on its side of the text when the page goes from right to left', () => {
    const orders = (): string[] => ['.mc-button-icon', '.mc-button-icon-right'].map((icon) => getComputedStyle(fixture.nativeElement.querySelector(icon)).order);
    expect(orders()).toEqual(['0', '1']);

    fixture.nativeElement.dir = 'rtl';
    expect(orders()).toEqual(['1', '-1']);
  });
});
