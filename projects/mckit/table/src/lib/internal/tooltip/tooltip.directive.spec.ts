import { afterEveryRender, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Tooltip } from './tooltip.directive';

@Component({
  imports: [Tooltip],
  template: `<div class="scroller">@if (shown()) { <button type="button" [mcTooltip]="text()">+</button> }</div>`,
  styles: `button { color: red }`,
})
class Host {
  readonly shown = signal(true);
  readonly text = signal('Edit');
}

describe('Tooltip', () => {
  let fixture: ComponentFixture<Host>;
  let scroller: HTMLElement;
  let button: HTMLElement;

  const tooltips = () => Array.from(document.querySelectorAll<HTMLElement>('body > [role="tooltip"]'));
  const texts = () => tooltips().map(({ textContent }) => textContent);
  const send = (type: string, target: EventTarget = button) => target.dispatchEvent(new Event(type));
  const press = (code: string) => document.dispatchEvent(new KeyboardEvent('keydown', { code }));

  beforeEach(() => {
    fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    scroller = fixture.nativeElement.querySelector('.scroller');
    button = fixture.nativeElement.querySelector('button');
  });

  it('should show the text while the pointer is over the element', () => {
    expect(texts()).toEqual([]);
    send('mouseenter');
    expect(texts()).toEqual(['Edit']);
    send('mouseleave');
    expect(texts()).toEqual([]);
  });

  it('should show it while a finger is on the element', () => {
    ['touchend', 'touchcancel'].forEach(end => {
      send('touchstart');
      expect(texts()).toEqual(['Edit']);
      send(end);
      expect(texts()).toEqual([]);
    });
  });

  it('should show only one, with the text of that moment', async () => {
    send('touchstart');
    fixture.componentInstance.text.set('Remove');
    await fixture.whenStable();
    send('mouseenter');
    expect(texts()).toEqual(['Remove']);
  });

  it('should have the styles of the component that uses it', () => {
    const [scope] = button.getAttributeNames().filter(name => name.startsWith('_ngcontent'));
    send('mouseenter');
    const [tooltip] = tooltips();
    expect([tooltip, ...tooltip.children].every(element => element.hasAttribute(scope))).toBeTrue();
  });

  it('should go away on click, on Escape, on resize and when what contains the element is scrolled', () => {
    const closers: Array<() => void> = [
      () => send('click'), () => press('Escape'), () => send('resize', window), () => send('scroll', scroller),
    ];
    closers.forEach(close => {
      send('mouseenter');
      expect(tooltips().length).toBe(1);
      close();
      expect(tooltips()).toEqual([]);
    });
  });

  it('should stay when the page is scrolled, because it moves with it, and with any other key', () => {
    send('mouseenter');
    send('scroll', document);
    press('KeyE');
    expect(tooltips().length).toBe(1);
  });

  it('should be above the dialog that contains the element', () => {
    scroller.style.cssText = 'position: relative; z-index: 5000';
    send('mouseenter');
    expect(tooltips()[0].style.zIndex).toBe('5001');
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
    checks = 0;
    ['mouseenter', 'mouseleave'].forEach(type => send(type));
    await fixture.whenStable();
    expect(checks).toBe(0);
  });
});
