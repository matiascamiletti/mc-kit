import { afterEveryRender, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCTooltipPosition } from '../entities/tooltip-position';
import { MCTooltipDirective } from './tooltip.directive';

@Component({
  imports: [MCTooltipDirective],
  template: `
    <p mcTooltip="Outer">
      @if (shown()) { <button type="button" [mcTooltip]="text()" [tooltipPosition]="position()">+</button> }
    </p>`,
})
class TestTooltipHostComponent {
  readonly shown = signal(true);
  readonly text = signal<string | undefined>('Edit');
  readonly position = signal<MCTooltipPosition>('right');
}

describe('MCTooltipDirective', () => {
  let fixture: ComponentFixture<TestTooltipHostComponent>;
  let outer: HTMLElement;
  let button: HTMLElement;

  const tooltips = () => Array.from(document.querySelectorAll<HTMLElement>('body > mc-tooltip > [role="tooltip"]'));
  const texts = () => tooltips().map(({ textContent }) => textContent);
  const send = (type: string, target: EventTarget = button) => target.dispatchEvent(new Event(type));

  beforeEach(() => {
    fixture = TestBed.createComponent(TestTooltipHostComponent);
    fixture.autoDetectChanges();
    outer = fixture.nativeElement.querySelector('p');
    button = fixture.nativeElement.querySelector('button');
  });

  it('should show the text while the pointer is over the element, until it is clicked', () => {
    expect(texts()).toEqual([]);
    ['mouseleave', 'click'].forEach(end => {
      send('mouseenter');
      expect(texts()).toEqual(['Edit']);
      send(end);
      expect(texts()).toEqual([]);
    });
  });

  it('should show it while a finger is on the element', () => {
    ['touchend', 'touchcancel'].forEach(end => {
      send('touchstart');
      expect(texts()).toEqual(['Edit']);
      send(end);
      expect(texts()).toEqual([]);
    });
  });

  it('should show only one for each element, with the text of that moment', async () => {
    send('touchstart');
    fixture.componentInstance.text.set('Remove');
    await fixture.whenStable();
    send('mouseenter');
    expect(texts()).toEqual(['Remove']);
  });

  it('should not show anything without a text', async () => {
    send('mouseenter');
    for (const text of ['', undefined]) {
      fixture.componentInstance.text.set(text);
      await fixture.whenStable();
      send('mouseenter');
      expect(texts()).toEqual([]);
    }
  });

  it('should show it on the side it is asked for', async () => {
    button.style.cssText = 'position: fixed; top: 100px; left: 200px';
    const { left, right, top, bottom } = button.getBoundingClientRect();
    const isOnSide: Record<MCTooltipPosition, (tooltip: DOMRect) => boolean> = {
      right: tooltip => tooltip.left > right, left: tooltip => tooltip.right < left,
      top: tooltip => tooltip.bottom < top, bottom: tooltip => tooltip.top > bottom,
    };
    for (const position of ['right', 'left', 'top', 'bottom'] as const) {
      fixture.componentInstance.position.set(position);
      await fixture.whenStable();
      send('mouseenter');
      expect(isOnSide[position](tooltips()[0].getBoundingClientRect())).withContext(position).toBeTrue();
    }
  });

  it('should show the ones of all the elements where the pointer is', () => {
    send('mouseenter', outer);
    send('mouseenter');
    expect(texts()).toEqual(['Outer', 'Edit']);
    send('mouseleave');
    expect(texts()).toEqual(['Outer']);
  });

  it('should go away along with the element', async () => {
    send('mouseenter');
    fixture.componentInstance.shown.set(false);
    await fixture.whenStable();
    expect(tooltips()).toEqual([]);
    send('mouseenter');
    expect(tooltips()).toEqual([]);
  });

  it('should not make the application check for changes', async () => {
    let checks = 0;
    TestBed.runInInjectionContext(() => afterEveryRender(() => { checks++; }));
    await fixture.whenStable();
    fixture.componentInstance.text.set('Remove');
    send('mouseenter');
    await fixture.whenStable();
    checks = 0;
    ['mouseleave', 'mouseenter', 'mouseleave'].forEach(type => send(type));
    send('mouseenter', outer);
    await fixture.whenStable();
    expect(checks).toBe(0);
  });

  it('should leave the styles of the tooltip in the page until the element goes away', async () => {
    const sheets = () => document.head.querySelectorAll('style').length;
    const before = sheets();
    send('mouseenter');
    expect(sheets()).toBe(before + 1);
    send('mouseleave');
    expect(sheets()).toBe(before + 1);
    fixture.componentInstance.shown.set(false);
    await fixture.whenStable();
    expect(sheets()).toBe(before);
  });
});
