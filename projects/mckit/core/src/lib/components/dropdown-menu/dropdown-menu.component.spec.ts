import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, QueryParamsHandling, Router } from '@angular/router';
import { MCDropdownMenuItem } from '../../entities/mc-dropdown-menu-item';
import { MCDropdownMenuComponent } from './dropdown-menu.component';

/** The items of PrimeNG, which applications may still have: they have to be valid without changing them. */
interface MenuItem {
  label?: string;
  icon?: string;
  command?(event: { originalEvent?: Event; item?: MenuItem; index?: number }): void;
  items?: MenuItem[];
  separator?: boolean;
  routerLink?: any;
  queryParamsHandling?: QueryParamsHandling;
  [key: string]: any;
}

@Component({
  imports: [MCDropdownMenuComponent],
  template: `
    <div #group class="group">
      <button type="button" class="main">Main</button><button type="button" class="arrow" (click)="menu.toggle($event)">Open</button>
    </div>
    <mc-dropdown-menu #menu ariaLabel="Fruits" [items]="items()" [anchor]="hasAnchor() ? group : undefined" />`,
  // It is measured without waiting for it to open.
  styles: '::ng-deep .mc-dropdown-menu { animation: none !important; }',
})
class TestMenuHostComponent {
  readonly menu = viewChild.required(MCDropdownMenuComponent);
  readonly items = signal<readonly MCDropdownMenuItem[]>([]);
  readonly hasAnchor = signal(false);
}

describe('MCDropdownMenuComponent', () => {
  let fixture: ComponentFixture<TestMenuHostComponent>;
  let group: HTMLElement;
  let arrow: HTMLElement;
  let chosen: string[];

  const panel = () => document.querySelector<HTMLElement>('body > [role="menu"]')!;
  const items = () => Array.from(panel().querySelectorAll<HTMLElement>('[role="menuitem"]'));
  const click = (element: HTMLElement) => {
    element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    element.click();
    fixture.detectChanges();
  };
  const press = (key: string, options: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options });
    document.activeElement!.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  const active = () => document.activeElement!.textContent!.trim();

  beforeEach(() => {
    chosen = [];
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(TestMenuHostComponent);
    fixture.componentInstance.items.set(['Apple', 'Banana', 'Blueberry', 'Cherry'].map(label => (
      { label, icon: 'pi pi-star', command: () => chosen.push(label) })));
    fixture.autoDetectChanges();
    group = fixture.nativeElement.querySelector('.group');
    group.style.cssText = 'position: fixed; top: 50px; left: 50px; display: flex; width: 400px';
    arrow = group.querySelector('.arrow')!;
  });

  afterEach(() => {
    fixture.destroy();
    document.body.removeAttribute('style');
  });

  it('should open in the body with its items, its name and the focus, and close with the same button', () => {
    expect([panel(), fixture.componentInstance.menu().isOpen()]).toEqual([null!, false]);
    click(arrow);
    expect(fixture.componentInstance.menu().isOpen()).toBeTrue();
    expect([panel().id, panel().getAttribute('aria-label')]).toEqual([fixture.componentInstance.menu().menuId, 'Fruits']);
    expect(items().map(item => item.textContent!.trim())).toEqual(['Apple', 'Banana', 'Blueberry', 'Cherry']);
    expect(items()[0].querySelector('.pi.pi-star')!.getAttribute('aria-hidden')).toBe('true');
    expect(document.activeElement).toBe(panel());
    click(arrow);
    expect([panel(), fixture.componentInstance.menu().isOpen()]).toEqual([null!, false]);
    expect(document.activeElement).toBe(arrow);
  });

  it('should close, give the focus back and then call the command of the item that is chosen', () => {
    const item: MCDropdownMenuItem = { label: 'Pear', id: 7 };
    const command = jasmine.createSpy().and.callFake(() => expect(document.activeElement).toBe(arrow));
    fixture.componentInstance.items.set([{ ...item, command }, { label: 'No command' }]);
    click(arrow);
    click(items()[0]);
    expect(panel()).toBeNull();
    expect(command).toHaveBeenCalledOnceWith({ originalEvent: jasmine.any(MouseEvent), item: { ...item, command } });
    click(arrow);
    click(items()[1]);
    expect(panel()).toBeNull();
  });

  it('should move through the items with the arrows, Home and End, without leaving the ends', () => {
    click(arrow);
    const moves = ['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'End', 'ArrowDown', 'Home'].map(key => {
      expect(press(key).defaultPrevented).toBeTrue();
      return active();
    });
    expect(moves).toEqual(['Apple', 'Banana', 'Apple', 'Apple', 'Cherry', 'Cherry', 'Apple']);
    press('Escape');
    click(arrow);
    press('ArrowUp');
    expect(active()).toBe('Cherry');
  });

  it('should go to the item that starts with what is typed', () => {
    jasmine.clock().install().mockDate(new Date(2027, 0, 1));
    try {
      click(arrow);
      const type = (key: string, pause: number) => { jasmine.clock().tick(pause); press(key); return active(); };
      expect([type('b', 0), type('L', 100), type('b', 600), type('b', 600), type('z', 600)])
        .toEqual(['Banana', 'Blueberry', 'Banana', 'Blueberry', 'Blueberry']);
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('should leave to the browser the shortcuts and the keys that press a button', () => {
    click(arrow);
    press('ArrowDown');
    expect([press('b', { ctrlKey: true }), press('b', { metaKey: true }), press('Enter'), press(' ')].some(event => event.defaultPrevented)).toBeFalse();
    expect(active()).toBe('Apple');
  });

  it('should close on Escape and on Tab, which goes on from the button', () => {
    for (const key of ['Escape', 'Tab']) {
      click(arrow);
      press('ArrowDown');
      expect(press(key).defaultPrevented).toBeFalse();
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(arrow);
    }
    expect(chosen).toEqual([]);
  });

  it('should close with a click outside, which keeps the focus, and when the window is resized', () => {
    click(arrow);
    const main = group.querySelector<HTMLElement>('.main')!;
    main.focus();
    click(main);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(main);
    click(arrow);
    window.dispatchEvent(new Event('resize'));
    fixture.detectChanges();
    expect(panel()).toBeNull();
  });

  it('should go next to the button, or to its anchor and as wide as it', () => {
    const box = () => {
      const { left, top, width } = panel().getBoundingClientRect();
      return [left, top, width].map(Math.round);
    };
    const { left, bottom } = arrow.getBoundingClientRect();
    click(arrow);
    expect(box().slice(0, 2)).toEqual([Math.round(left), Math.round(bottom + 2)]);
    expect(box()[2]).toBeLessThan(400);
    fixture.componentInstance.hasAnchor.set(true);
    fixture.detectChanges();
    expect(box()).toEqual([50, Math.round(group.getBoundingClientRect().bottom + 2), 400]);
  });

  it('should stay above the button when there is no room below, also with more items', () => {
    group.style.top = 'auto';
    group.style.bottom = '0';
    click(arrow);
    const gap = () => Math.round(arrow.getBoundingClientRect().top - panel().getBoundingClientRect().bottom);
    expect([panel().hasAttribute('data-top'), gap()]).toEqual([true, 2]);
    fixture.componentInstance.items.update(items => [...items, { label: 'Lemon' }]);
    fixture.detectChanges();
    expect([items().length, gap()]).toEqual([5, 2]);
  });

  it('should be above the dialog that contains the button, and never larger than the window', () => {
    group.style.zIndex = '5000';
    fixture.componentInstance.items.set(Array.from({ length: 200 }, () => ({ label: 'A very long label '.repeat(50) })));
    click(arrow);
    const { left, top, right, bottom } = panel().getBoundingClientRect();
    expect(panel().style.zIndex).toBe('5001');
    expect([left >= 0, top >= 0, right <= innerWidth, bottom <= innerHeight]).toEqual([true, true, true, true]);
  });

  it('should have its own look and follow the theme of the application', () => {
    click(arrow);
    const look = () => {
      const [menu, item] = [getComputedStyle(panel()), getComputedStyle(items()[0])];
      return [menu.backgroundColor, menu.borderTopColor, item.color, item.backgroundColor];
    };
    expect(look()).toEqual(['rgb(255, 255, 255)', 'rgb(226, 232, 240)', 'rgb(51, 65, 85)', 'rgba(0, 0, 0, 0)']);
    press('ArrowDown');
    expect(look().slice(2)).toEqual(['rgb(30, 41, 59)', 'rgb(241, 245, 249)']);
    document.body.style.cssText = '--p-content-background: rgb(1, 2, 3); --p-tieredmenu-item-focus-color: rgb(4, 5, 6)';
    expect([look()[0], look()[2]]).toEqual(['rgb(1, 2, 3)', 'rgb(4, 5, 6)']);
  });

  it('should take the items of PrimeNG', () => {
    const item: MenuItem = { label: 'Old', icon: 'pi pi-check', items: undefined, routerLink: undefined, queryParamsHandling: 'merge', command: ({ item }) => chosen.push(item!.label!) };
    fixture.componentInstance.items.set([item]);
    click(arrow);
    click(items()[0]);
    expect(chosen).toEqual(['Old']);
  });

  it('should have links, separators and groups, and not the items that are not visible', () => {
    fixture.componentInstance.items.set([
      { label: 'Hidden', visible: false },
      { label: 'Account', items: [{ label: 'Profile', routerLink: '/profile', queryParams: { tab: 1 } }, { label: 'Secret', visible: false }] },
      { separator: true },
      { separator: true, visible: false },
      { label: 'Help', url: 'https://example.com/help' },
      { label: 'Here', url: '/here', target: '_self' },
      { label: 'Closed', disabled: true, routerLink: '/closed' },
      { label: 'Hidden group', visible: false, items: [{ label: 'Inside' }] },
    ]);
    click(arrow);
    expect(Array.from(panel().children, item => `${item.getAttribute('role')} ${item.textContent!.trim()}`))
      .toEqual(['none Account', 'none Profile', 'separator ', 'none Help', 'none Here', 'none Closed']);
    expect(items().map(item => [item.tagName, item.getAttribute('href'), item.getAttribute('target'), item.tabIndex]))
      .toEqual([['A', '/profile?tab=1', null, -1], ['A', 'https://example.com/help', '_blank', -1], ['A', '/here', '_self', -1], ['BUTTON', null, null, -1]]);
    expect(items()[3].matches(':disabled')).toBeTrue();
  });

  it('should go to the page of a link, and call its command too', async () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    const command = jasmine.createSpy();
    fixture.componentInstance.items.set([{ label: 'Profile', routerLink: '/profile', command }]);
    click(arrow);
    click(items()[0]);
    expect(panel()).toBeNull();
    await fixture.whenStable();
    click(arrow);
    press('ArrowDown');
    expect(press(' ').defaultPrevented).toBeTrue();
    expect(panel()).toBeNull();
    expect([navigate.calls.count(), command.calls.count()]).toEqual([2, 2]);
    expect(String(navigate.calls.mostRecent().args[0])).toBe('/profile');
  });

  it('should skip with the keyboard what cannot be chosen, and do nothing when it is clicked', () => {
    fixture.componentInstance.items.set([
      { label: 'Zero', disabled: true, command: () => chosen.push('Zero') },
      { label: 'Group', items: [{ label: 'One' }] },
      { separator: true },
      { label: 'Two', visible: false },
      { label: 'Three', url: '#three' },
      { label: 'Last', disabled: true },
    ]);
    click(arrow);
    expect(['ArrowDown', 'ArrowDown', 'ArrowDown', 'Home', 'End', 'o', 'z'].map(key => { press(key); return active(); }))
      .toEqual(['One', 'Three', 'Three', 'One', 'Three', 'One', 'One']);
    click(items()[0]);
    click(panel().querySelector<HTMLElement>('.mc-dropdown-menu-heading')!);
    expect(panel()).not.toBeNull();
    expect(chosen).toEqual([]);
  });

  it('should show the changes that the application made in its items while it was closed', () => {
    const item: MCDropdownMenuItem = { label: 'Before' };
    fixture.componentInstance.items.set([item, { label: 'Other' }]);
    click(arrow);
    click(arrow);
    Object.assign(item, { label: 'After', disabled: true });
    click(arrow);
    expect([items()[0].textContent!.trim(), items()[0].matches(':disabled')]).toEqual(['After', true]);
  });

  it('should leave nothing in the page when its component goes away', () => {
    click(arrow);
    fixture.destroy();
    expect(panel()).toBeNull();
  });
});
