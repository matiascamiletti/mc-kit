import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCDialogPosition } from '../../entities/dialog-position';
import { MCDialogComponent } from './dialog.component';

@Component({
  imports: [MCDialogComponent],
  template: `
    <button type="button" class="opener" (click)="visible.set(true)">Open</button>
    <mc-dialog [(visible)]="visible" [header]="header()" ariaLabel="Options" width="300px" [position]="position()"
      [closable]="closable()" [dismissableMask]="dismissable()"
      [footer]="hasFooter() ? footer : undefined" panelClass="mine" [panelStyle]="{ 'max-height': '50%' }">
      @if (hasFields()) {
        <input class="first">
        <button type="button" class="last" (click)="inner.set(true)">Last</button>
      }
      @if (hasChosen()) {
        <button type="button" class="chosen" data-autofocus>Chosen</button>
      }
      <p>Text</p>
      <mc-dialog [(visible)]="inner" ariaLabel="Inner">Inside</mc-dialog>
    </mc-dialog>
    <ng-template #footer><button type="button" class="save">Save</button></ng-template>`,
  // It is measured without waiting for it to open.
  styles: '::ng-deep .mc-dialog, ::ng-deep .mc-dialog-mask { animation: none !important; }',
})
class TestDialogHostComponent {
  readonly visible = signal(false);
  readonly inner = signal(false);
  readonly header = signal<string | undefined>(undefined);
  readonly position = signal<MCDialogPosition>('center');
  readonly closable = signal(true);
  readonly dismissable = signal(false);
  readonly hasFields = signal(true);
  readonly hasFooter = signal(false);
  readonly hasChosen = signal(false);
}

describe('MCDialogComponent', () => {
  let fixture: ComponentFixture<TestDialogHostComponent>;
  let host: TestDialogHostComponent;
  let opener: HTMLElement;

  const panel = (name = 'Options') => document.querySelector<HTMLElement>(`body > .mc-dialog-mask > [aria-label="${name}"]`)!;
  const find = (selector: string) => panel().querySelector<HTMLElement>(selector)!;
  const edge = (which: 'first' | 'last') => panel().parentElement!.querySelector<HTMLElement>(`:scope > span:${which}-child`)!;
  const open = () => {
    opener.focus();
    opener.click();
    fixture.detectChanges();
  };
  const press = (key: string, target: EventTarget = document.activeElement!, shiftKey = false) => {
    const event = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  const pressMask = () => {
    const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    panel().parentElement!.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(TestDialogHostComponent);
    fixture.autoDetectChanges();
    host = fixture.componentInstance;
    opener = fixture.nativeElement.querySelector('.opener');
  });

  afterEach(() => {
    fixture.destroy();
    document.body.removeAttribute('style');
  });

  it('should open over the page, in the body, and stop its scroll', () => {
    expect(panel()).toBeNull();
    open();
    expect(panel().getAttribute('aria-modal')).toBe('true');
    expect(panel().offsetWidth).toBe(300);
    expect(panel().parentElement!.style.zIndex).toBe('1000');
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('should give the focus to the element that its content chooses', () => {
    open();
    expect(document.activeElement).toBe(find('.first'));
    find('[aria-label="Close"]').click();
    fixture.detectChanges();

    host.hasChosen.set(true);
    open();
    expect(document.activeElement).toBe(find('.chosen'));
  });

  it('should close with its button, and give back the scroll and the focus', () => {
    open();
    find('[aria-label="Close"]').click();
    fixture.detectChanges();
    expect(panel()).toBeNull();
    expect(host.visible()).toBeFalse();
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(opener);
  });

  it('should take its name from the title', () => {
    host.header.set('Settings');
    open();
    const dialog = document.querySelector('body > .mc-dialog-mask > [role="dialog"]')!;
    expect(dialog.hasAttribute('aria-label')).toBeFalse();
    expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)!.textContent).toBe('Settings');
  });

  it('should have its own look and follow the theme of the application', () => {
    open();
    const look = () => {
      const { backgroundColor, color, borderRadius } = getComputedStyle(panel());
      return [backgroundColor, color, borderRadius, getComputedStyle(panel().parentElement!).backgroundColor];
    };
    expect(look()).toEqual(['rgb(255, 255, 255)', 'rgb(51, 65, 85)', '12px', 'rgba(0, 0, 0, 0.4)']);
    document.body.style.cssText = '--p-dialog-background: rgb(1, 2, 3); --p-overlay-modal-color: rgb(4, 5, 6); --p-mask-background: rgb(7, 8, 9)';
    expect(look()).toEqual(['rgb(1, 2, 3)', 'rgb(4, 5, 6)', '12px', 'rgb(7, 8, 9)']);
  });

  it('should go to each place of the screen', () => {
    open();
    const places: Record<MCDialogPosition, readonly [string, string]> = {
      center: ['center', 'center'], top: ['center', 'start'], bottom: ['center', 'end'],
      left: ['start', 'center'], right: ['end', 'center'], topleft: ['start', 'start'], topright: ['end', 'start'],
      bottomleft: ['start', 'end'], bottomright: ['end', 'end'],
    };
    const place = (before: number, after: number) => Math.abs(before - after) <= 1 ? 'center' : before < after ? 'start' : 'end';
    for (const [position, expected] of Object.entries(places)) {
      host.position.set(position as MCDialogPosition);
      fixture.detectChanges();
      const box = panel().getBoundingClientRect();
      const mask = panel().parentElement!.getBoundingClientRect();
      expect([place(box.left, mask.right - box.right), place(box.top, mask.bottom - box.bottom)]).withContext(position).toEqual([...expected]);
    }
  });

  it('should focus the first thing of its content, or the close button, or itself', () => {
    open();
    expect(document.activeElement).toBe(find('.first'));
    press('Escape');
    host.hasFields.set(false);
    fixture.detectChanges();
    open();
    expect(document.activeElement).toBe(find('[aria-label="Close"]'));
    press('Escape');
    host.closable.set(false);
    fixture.detectChanges();
    open();
    expect(document.activeElement).toBe(panel());
  });

  it('should have a footer below the content, which gets the focus when there is nothing in the content', () => {
    host.hasFields.set(false);
    host.hasFooter.set(true);
    fixture.detectChanges();
    open();
    expect(find('.mc-dialog-content + .mc-dialog-footer > .save')).not.toBeNull();
    expect(document.activeElement).toBe(find('.save'));
  });

  it('should have the classes and the styles that it is given', () => {
    open();
    expect(panel().matches('.mc-dialog.mine')).toBeTrue();
    expect([panel().style.maxHeight, panel().style.width]).toEqual(['50%', '300px']);
  });

  it('should go above a dialog of another library', () => {
    const other = document.createElement('div');
    other.innerHTML = '<div role="dialog" style="position: fixed; z-index: 1102"><p>Other</p></div>';
    document.body.append(other);
    open();
    expect(Number(panel().parentElement!.style.zIndex)).toBeGreaterThanOrEqual(1102);
    other.remove();
  });

  it('should wait for its animation to give the focus to its content, unless the user moves it before', async () => {
    const style = document.createElement('style');
    style.textContent = '@keyframes test-grow { from { scale: 0.5; } } .mc-dialog.mc-dialog.mine { animation: test-grow 50ms !important; }';
    document.head.append(style);
    const finish = () => Promise.all(panel().getAnimations().map(({ finished }) => finished)).then(() => new Promise(resolve => setTimeout(resolve)));
    open();
    expect(document.activeElement).toBe(panel());
    await finish();
    expect(document.activeElement).toBe(find('.first'));
    press('Escape');
    open();
    find('.last').focus();
    await finish();
    expect(document.activeElement).toBe(find('.last'));
    style.remove();
  });

  it('should keep the focus inside', () => {
    open();
    find('.last').focus();
    edge('last').focus();
    expect(document.activeElement).toBe(find('[aria-label="Close"]'));
    edge('first').focus();
    expect(document.activeElement).toBe(find('.last'));
  });

  it('should take the focus back when what had it goes away', () => {
    open();
    (document.activeElement as HTMLElement).blur();
    expect(press('Tab', document.body).defaultPrevented).toBeTrue();
    expect(document.activeElement).toBe(find('[aria-label="Close"]'));
    (document.activeElement as HTMLElement).blur();
    press('Tab', document.body, true);
    expect(document.activeElement).toBe(find('.last'));
    expect(press('Tab').defaultPrevented).toBeFalse();
  });

  it('should close on Escape, without what is under it knowing, unless something inside keeps the key', () => {
    const under = jasmine.createSpy();
    document.addEventListener('keydown', under);
    open();
    const keep = (event: Event) => event.preventDefault();
    find('.first').addEventListener('keydown', keep);
    press('Escape');
    expect(panel()).not.toBeNull();
    find('.first').removeEventListener('keydown', keep);
    under.calls.reset();
    press('Escape');
    expect(panel()).toBeNull();
    expect(under).not.toHaveBeenCalled();
    document.removeEventListener('keydown', under);
  });

  it('should only close with a click outside when it is asked to', () => {
    open();
    expect(pressMask().defaultPrevented).toBeTrue();
    expect(panel()).not.toBeNull();
    host.dismissable.set(true);
    fixture.detectChanges();
    find('p').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    fixture.detectChanges();
    expect(panel()).not.toBeNull();
    pressMask();
    expect(panel()).toBeNull();
  });

  it('should not let the user close it when it is not closable', () => {
    host.closable.set(false);
    host.dismissable.set(true);
    fixture.detectChanges();
    open();
    expect(find('[aria-label="Close"]')).toBeNull();
    press('Escape');
    pressMask();
    expect(panel()).not.toBeNull();
  });

  it('should close one at a time when there is another one over it', () => {
    open();
    find('.last').focus();
    find('.last').click();
    fixture.detectChanges();
    expect(Number(panel('Inner').parentElement!.style.zIndex)).toBe(1001);
    press('Escape', document.body);
    expect(panel('Inner')).toBeNull();
    expect(panel()).not.toBeNull();
    expect(document.activeElement).toBe(find('.last'));
    expect(document.body.style.overflow).toBe('hidden');
    press('Escape');
    expect(panel()).toBeNull();
    expect(document.body.style.overflow).toBe('');
  });

  it('should leave the page as it was when its component goes away', () => {
    open();
    fixture.destroy();
    expect(panel()).toBeNull();
    expect(document.body.style.overflow).toBe('');
  });
});
