import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCSpinnerComponent } from './spinner.component';

@Component({
  imports: [MCSpinnerComponent],
  template: `
    <mc-spinner />
    <mc-spinner ariaLabel="Saving" strokeWidth="8" fill="red" animationDuration=".5s" class="small" />`,
  changeDetection: ChangeDetectionStrategy.Eager
})
class Page {}

describe('MCSpinnerComponent', () => {
  let page: ComponentFixture<Page>;
  let spinner: HTMLElement;
  let custom: HTMLElement;
  let appStyles: HTMLStyleElement;

  const styles = (target: Element, ...names: string[]) => names.map(name => getComputedStyle(target).getPropertyValue(name));
  const circles = (target: Element) => Array.from(target.querySelectorAll('circle'));
  const theme = (variables: Record<string, string>) =>
    Object.entries(variables).forEach(([name, value]) => page.nativeElement.style.setProperty(name, value));
  /** Stops the animations of an element at a moment, in milliseconds. */
  const stopAt = (target: Element, time: number) => target.getAnimations().forEach(animation => {
    animation.pause();
    animation.currentTime = time;
  });

  beforeEach(() => {
    // The styles of an application come before those of the components.
    appStyles = document.createElement('style');
    document.head.prepend(appStyles);
    page = TestBed.createComponent(Page);
    page.detectChanges();
    [spinner, custom] = Array.from(page.nativeElement.querySelectorAll('mc-spinner'));
  });

  afterEach(() => appStyles.remove());

  it('should tell assistive technologies that something is loading', () => {
    expect(['role', 'aria-busy', 'aria-label'].map(name => spinner.getAttribute(name))).toEqual(['progressbar', 'true', 'loading']);
    expect(custom.getAttribute('aria-label')).toBe('Saving');
  });

  it('should be a circle of 100px over its track, in the line of the text', () => {
    expect(styles(spinner, 'display', 'width', 'height')).toEqual(['inline-flex', '100px', '100px']);
    expect(styles(spinner.querySelector('svg')!, 'width', 'height')).toEqual(['100px', '100px']);
    expect(circles(spinner).length).toBe(2);
    circles(spinner).forEach(circle => expect(styles(circle, 'r', 'fill', 'stroke-width')).toEqual(['48px', 'none', '4px']));
  });

  it('should keep the circle inside its box with any stroke, and take a fill and a duration', () => {
    circles(custom).forEach(circle => expect(styles(circle, 'r', 'fill', 'stroke-width')).toEqual(['46px', 'rgb(255, 0, 0)', '8px']));
    expect(styles(custom.querySelector('svg')!, 'animation-duration')).toEqual(['0.5s']);
    expect(styles(spinner.querySelector('svg')!, 'animation-duration')).toEqual(['2s']);
  });

  it('should turn while the line grows and shrinks', () => {
    const svg = spinner.querySelector('svg')!;
    const [track, line] = circles(spinner);
    stopAt(svg, 500);
    expect(styles(svg, 'transform')[0]).toContain('matrix(0, 1, -1, 0');
    expect(track.getAnimations().length).toBe(0);
    expect(line.getAnimations().map(animation => animation.effect!.getComputedTiming().iterations)).toEqual([Infinity, Infinity]);

    stopAt(line, 0);
    expect(styles(line, 'stroke-dasharray', 'stroke-dashoffset', 'stroke-linecap')).toEqual(['1px, 302px', '0px', 'round']);
    stopAt(line, 750);
    expect(styles(line, 'stroke-dasharray', 'stroke-dashoffset')).toEqual(['136px, 302px', '-54px']);
  });

  it('should go through four colors', () => {
    const line = circles(spinner)[1];
    const colors = [0, 2400, 3960, 4800, 5400].map(time => {
      stopAt(line, time);
      return styles(line, 'stroke')[0];
    });
    expect(colors).toEqual(['rgb(239, 68, 68)', 'rgb(59, 130, 246)', 'rgb(34, 197, 94)', 'rgb(234, 179, 8)', 'rgb(234, 179, 8)']);
    expect(styles(circles(spinner)[0], 'stroke')).toEqual(['rgb(226, 232, 240)']);
  });

  it('should follow the theme of the application, in general and just for the spinner', () => {
    const [track, line] = circles(spinner);
    const look = () => [0, 2400, 3960, 4800].map(time => {
      stopAt(line, time);
      return styles(line, 'stroke')[0];
    });
    theme({ '--p-content-border-color': 'rgb(9, 9, 9)', '--p-red-500': 'rgb(1, 1, 1)', '--p-blue-500': 'rgb(2, 2, 2)', '--p-green-500': 'rgb(3, 3, 3)', '--p-yellow-500': 'rgb(4, 4, 4)' });
    expect(styles(track, 'stroke')).toEqual(['rgb(9, 9, 9)']);
    expect(look()).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)', 'rgb(3, 3, 3)', 'rgb(4, 4, 4)']);

    theme({ '--p-progressspinner-color-one': 'rgb(5, 5, 5)', '--p-progressspinner-color-two': 'rgb(6, 6, 6)', '--p-progressspinner-color-three': 'rgb(7, 7, 7)', '--p-progressspinner-color-four': 'rgb(8, 8, 8)' });
    expect(look()).toEqual(['rgb(5, 5, 5)', 'rgb(6, 6, 6)', 'rgb(7, 7, 7)', 'rgb(8, 8, 8)']);
  });

  it('should have the dark colors in a dark page', () => {
    page.nativeElement.style.colorScheme = 'dark';
    const [track, line] = circles(spinner);
    stopAt(line, 0);
    expect([track, line].flatMap(circle => styles(circle, 'stroke'))).toEqual(['rgb(63, 63, 70)', 'rgb(248, 113, 113)']);
  });

  it('should let the application change its size with a class', () => {
    appStyles.append('@layer base, utilities; @layer utilities { .small { width: 40px; height: 40px } }');
    expect(styles(custom, 'width', 'height')).toEqual(['40px', '40px']);
    expect(styles(custom.querySelector('svg')!, 'width', 'height')).toEqual(['40px', '40px']);
  });

  it('should not be reached by the classes that an application has for its own things', () => {
    appStyles.append('.stroke-track, .stroke-one, .animate-line, .animate-turn, .track, .line, .turn { opacity: 0 }');
    const parts = Array.from(spinner.querySelectorAll('svg, circle'));
    expect(parts.map(part => styles(part, 'opacity')[0])).toEqual(['1', '1', '1']);

    const names = parts.flatMap(({ classList }) => Array.from(classList));
    expect(names.filter(name => !name.includes('spinner'))).withContext('only those of Tailwind can be generic').toEqual(['size-full']);
  });
});
