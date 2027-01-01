import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCPopoverComponent } from './popover.component';

@Component({
  imports: [MCPopoverComponent],
  template: `
    <div class="scroller">
      <button type="button" (click)="popover.toggle($event)">One</button>
      <button type="button" (click)="popover.toggle($event)"><i>Two</i></button>
      <p>Outside</p>
    </div>
    <mc-popover #popover ariaLabel="Options">
      <div [style.height.px]="height()" style="width: 200px">
        @if (hasItem()) { <button type="button" class="item" (click)="hasItem.set(false)">Remove</button> }
      </div>
    </mc-popover>`,
  // It is measured without waiting for it to open.
  styles: '::ng-deep .mc-popover { transition: none !important; }',
})
class TestPopoverHostComponent {
  readonly popover = viewChild.required(MCPopoverComponent);
  readonly height = signal(100);
  readonly hasItem = signal(true);
}

describe('MCPopoverComponent', () => {
  let fixture: ComponentFixture<TestPopoverHostComponent>;
  let scroller: HTMLElement;
  let one: HTMLElement;
  let two: HTMLElement;
  let outside: HTMLElement;

  const panel = () => document.querySelector<HTMLElement>('body > [role="dialog"]')!;
  const item = () => panel().querySelector<HTMLElement>('.item')!;
  const click = (element: HTMLElement) => {
    element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    element.click();
    fixture.detectChanges();
  };
  const press = (key: string, target: EventTarget = document) => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    fixture.detectChanges();
  };
  const nextFrames = () => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

  beforeEach(() => {
    fixture = TestBed.createComponent(TestPopoverHostComponent);
    fixture.autoDetectChanges();
    scroller = fixture.nativeElement.querySelector('.scroller');
    scroller.style.cssText = 'position: fixed; top: 50px; left: 50px';
    [one, two] = Array.from(scroller.querySelectorAll('button'));
    outside = scroller.querySelector('p')!;
  });

  afterEach(() => {
    fixture.destroy();
    document.body.removeAttribute('style');
    window.scrollTo(0, 0);
  });

  it('should open and close with the same button, in the body and with a name', () => {
    expect(panel()).toBeNull();
    click(one);
    expect(panel().getAttribute('aria-label')).toBe('Options');
    expect(item()).not.toBeNull();
    click(one);
    expect(panel()).toBeNull();
  });

  it('should move to another element that opens it', () => {
    click(one);
    click(two.querySelector('i')!);
    expect(document.querySelectorAll('[role="dialog"]').length).toBe(1);
    expect(Math.abs(panel().getBoundingClientRect().left - two.getBoundingClientRect().left)).toBeLessThan(1);
  });

  it('should have its own look and follow the theme of the application', () => {
    click(one);
    const look = () => {
      const { backgroundColor, color, padding, borderRadius } = getComputedStyle(panel());
      return [backgroundColor, color, padding, borderRadius];
    };
    expect(look()).toEqual(['rgb(255, 255, 255)', 'rgb(51, 65, 85)', '10px', '6px']);
    document.body.style.cssText = '--p-popover-background: rgb(1, 2, 3); --p-overlay-popover-color: rgb(4, 5, 6)';
    expect(look().slice(0, 2)).toEqual(['rgb(1, 2, 3)', 'rgb(4, 5, 6)']);
  });

  it('should go below the element, or above when there is no room, with an arrow', () => {
    const arrow = () => getComputedStyle(panel().querySelector('.mc-popover-arrow')!).display;
    click(one);
    expect(Math.round(panel().getBoundingClientRect().top - one.getBoundingClientRect().bottom)).toBe(10);
    expect([panel().hasAttribute('data-bottom'), arrow()]).toEqual([true, 'block']);
    click(one);
    scroller.style.cssText = 'position: fixed; bottom: 0; left: 50px';
    click(one);
    expect(Math.round(one.getBoundingClientRect().top - panel().getBoundingClientRect().bottom)).toBe(10);
    expect([panel().hasAttribute('data-top'), arrow()]).toEqual([true, 'block']);
  });

  it('should stay next to the element when it is above and its content grows', async () => {
    scroller.style.cssText = 'position: fixed; bottom: 0; left: 50px';
    click(one);
    fixture.componentInstance.height.set(150);
    fixture.detectChanges();
    await nextFrames();
    expect(panel().offsetHeight).toBeGreaterThan(150);
    expect(Math.round(one.getBoundingClientRect().top - panel().getBoundingClientRect().bottom)).toBe(10);
  });

  it('should be above the dialog that contains the element', () => {
    scroller.style.zIndex = '5000';
    click(one);
    expect(panel().style.zIndex).toBe('5001');
  });

  it('should close with the clicks outside, but not with the ones inside, even if what is clicked goes away', () => {
    click(one);
    click(item());
    expect(item()).toBeNull();
    expect(panel()).not.toBeNull();
    click(outside);
    expect(panel()).toBeNull();
  });

  it('should stay open with the clicks in what its content opens in the body, even if it goes away', () => {
    click(one);
    const list = document.body.appendChild(document.createElement('ul'));
    const option = list.appendChild(document.createElement('li'));
    option.addEventListener('click', () => list.remove());
    click(option);
    expect(list.isConnected).toBeFalse();
    expect(panel()).not.toBeNull();
  });

  it('should stay open when a text is selected from inside to outside', () => {
    click(one);
    item().dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    document.body.click();
    fixture.detectChanges();
    expect(panel()).not.toBeNull();
    document.body.click();
    fixture.detectChanges();
    expect(panel()).toBeNull();
  });

  it('should close on Escape and give the focus back, unless something inside keeps the key', () => {
    click(one);
    item().focus();
    const keep = (event: Event) => event.stopPropagation();
    item().addEventListener('keydown', keep);
    press('Escape', item());
    expect(panel()).not.toBeNull();
    item().removeEventListener('keydown', keep);
    press('a', item());
    expect(panel()).not.toBeNull();
    press('Escape', item());
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(one);
  });

  it('should close when a scroll moves the element away, but not when the page moves both', () => {
    document.body.style.height = '5000px';
    scroller.style.cssText = 'height: 30px; overflow: auto';
    click(one);
    window.scrollTo(0, 100);
    document.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(panel()).not.toBeNull();
    scroller.scrollTop = 10;
    scroller.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(panel()).toBeNull();
  });

  it('should close when the window is resized', () => {
    click(one);
    window.dispatchEvent(new Event('resize'));
    fixture.detectChanges();
    expect(panel()).toBeNull();
  });

  it('should leave nothing in the page when its component goes away', () => {
    click(one);
    fixture.destroy();
    expect(panel()).toBeNull();
  });
});
