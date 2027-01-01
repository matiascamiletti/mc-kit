import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { MCBreadcrumbItem } from '../../entities/breadcrumb-item';
import { MCBreadcrumbComponent } from './breadcrumb.component';

@Component({ imports: [MCBreadcrumbComponent], template: '<mc-breadcrumb [items]="items()" />' })
class Page {
  readonly items = signal<MCBreadcrumbItem[] | undefined>(undefined);
}

describe('MCBreadcrumbComponent', () => {
  let fixture: ComponentFixture<Page>;
  let element: HTMLElement;

  const links = () => Array.from(element.querySelectorAll('a'));
  /** Shows the levels and returns the link of the first one. */
  const show = (...items: MCBreadcrumbItem[]): HTMLAnchorElement => {
    fixture.componentInstance.items.set(items);
    fixture.detectChanges();
    return links()[0];
  };
  const canHaveFocus = (link: HTMLElement) => {
    link.focus();
    return document.activeElement === link;
  };
  /** Returns whether the browser goes on with the key, as it does with the ones that nobody cancels. */
  const press = (key: string, link: HTMLElement) => link.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
    fixture = TestBed.createComponent(Page);
    element = fixture.nativeElement.querySelector('mc-breadcrumb');
    // Without this, a click on a link would take the browser out of the tests.
    element.addEventListener('click', event => event.preventDefault());
  });

  describe('levels', () => {
    /** The text of each level, and `>` for each arrow. */
    const trail = () => Array.from(element.querySelectorAll('li')).map(level => level.querySelector('svg') ? '>' : level.textContent!.trim());

    it('should have an arrow between them, that screen readers do not see', () => {
      show({ label: 'Home' }, { label: 'Users' }, { label: 'Ada' });
      expect(trail()).toEqual(['Home', '>', 'Users', '>', 'Ada']);
      expect(element.querySelector('nav')!.getAttribute('aria-label')).toBe('Breadcrumb');
      element.querySelectorAll('li:has(svg)').forEach(arrow => expect(arrow.getAttribute('aria-hidden')).toBe('true'));
    });

    it('should not be there, nor their arrow, when they are not visible', () => {
      show({ label: 'One', visible: false }, { label: 'Two' }, { label: 'Three', visible: false }, { label: 'Four', visible: true }, { label: 'Five', visible: false });
      expect(trail()).toEqual(['Two', '>', 'Four']);
    });

    it('should be able to come later', () => {
      fixture.detectChanges();
      expect(trail()).toEqual([]);
      show({ label: 'Home' });
      expect(trail()).toEqual(['Home']);
    });

    it('should have an icon, that screen readers do not see, a label or both', () => {
      show({ label: 'Home', icon: 'pi pi-home' }, { icon: 'pi pi-user' }, { label: 'Ada' });
      expect(links().map(link => Array.from(link.children).map(({ ariaHidden, className }) => /pi pi-\w+/.exec(className)?.[0] ?? `label ${ariaHidden}`)))
        .toEqual([['pi pi-home', 'label null'], ['pi pi-user'], ['label null']]);
      expect(Array.from(element.querySelectorAll('.pi')).map(({ ariaHidden }) => ariaHidden)).toEqual(['true', 'true']);
    });

    it('should take the label for HTML only when it is asked for, and without what is not safe', () => {
      show({ label: '<b>Home</b>' }, { label: '<b onclick="alert()">Users</b>', escape: false });
      expect(links()[0].textContent!.trim()).toBe('<b>Home</b>');
      expect(links()[1].querySelector('b')!.outerHTML).toBe('<b>Users</b>');
    });
  });

  describe('links', () => {
    it('should go to a page of the application without loading it again', async () => {
      const router = TestBed.inject(Router);
      const link = show({ label: 'Ada', routerLink: ['/users', 7], queryParams: { tab: 'roles' }, fragment: 'admin', state: { from: 'list' } });
      expect(link.getAttribute('href')).toBe('/users/7?tab=roles#admin');

      const navigate = spyOn(router, 'navigateByUrl').and.callThrough();
      link.click();
      await fixture.whenStable();
      expect(router.url).toBe('/users/7?tab=roles#admin');
      expect(navigate.calls.mostRecent().args[1]!.state).toEqual({ from: 'list' });
    });

    it('should pass the rest of the options of the navigation to Angular', async () => {
      const router = TestBed.inject(Router);
      await router.navigateByUrl('/?page=2#top');
      const link = show({ routerLink: '/users', queryParams: { tab: 1 }, queryParamsHandling: 'merge', preserveFragment: true, skipLocationChange: true, replaceUrl: true });
      expect(link.getAttribute('href')).toBe('/users?page=2&tab=1#top');

      const navigate = spyOn(router, 'navigateByUrl');
      link.click();
      expect(navigate.calls.mostRecent().args[1]).toEqual(jasmine.objectContaining({ skipLocationChange: true, replaceUrl: true }));
    });

    it('should open any other address in another tab, and the pages of the application in the same one, unless it is said otherwise', () => {
      show({ url: 'https://example.com/a?b=c' }, { url: '/help', target: '_self' }, { routerLink: '/users' }, { routerLink: '/users', target: '_blank' });
      expect(links().map(link => [link.getAttribute('href'), link.getAttribute('target')]))
        .toEqual([['https://example.com/a?b=c', '_blank'], ['/help', '_self'], ['/users', null], ['/users', '_blank']]);
    });

    it('should call the command of the level on click, whether there is a link or not', () => {
      const command = jasmine.createSpy('command');
      const items: MCBreadcrumbItem[] = [{ command }, { command, url: '/help' }, { command, routerLink: '/users' }];
      show(...items);
      links().forEach(link => link.click());
      expect(command.calls.allArgs().map(([event]) => items.indexOf(event.item))).toEqual([0, 1, 2]);
      expect(command.calls.allArgs().map(([event]) => event.originalEvent.type)).toEqual(['click', 'click', 'click']);
    });

    it('should work with the keyboard when there is just a command', () => {
      const command = jasmine.createSpy('command');
      const link = show({ label: 'Back', command });
      expect([canHaveFocus(link), link.getAttribute('role'), getComputedStyle(link).cursor]).toEqual([true, 'link', 'pointer']);
      press('a', link);
      expect(command).not.toHaveBeenCalled();
      press('Enter', link);
      expect(command).toHaveBeenCalledTimes(1);
    });

    it('should leave the keyboard to the browser when there is an address, so the command is not called twice', () => {
      const command = jasmine.createSpy('command');
      show({ command, url: '/help' }, { command, routerLink: '/users' });
      expect(links().map(link => press('Enter', link))).toEqual([true, true]);
      expect(command).not.toHaveBeenCalled();
    });

    it('should be just a text when there is nowhere to go', () => {
      show({ label: 'Ada' }, { label: 'Ada', url: '' });
      expect(links().map(link => [link.hasAttribute('href'), link.hasAttribute('role'), canHaveFocus(link)]))
        .toEqual(Array(2).fill([false, false, false]));
    });

    it('should do nothing when the level is disabled', () => {
      const command = jasmine.createSpy('command');
      const disabled = { disabled: true, tabindex: '0', command };
      show(disabled, { ...disabled, url: '/help' }, { ...disabled, routerLink: '/users' });
      links().forEach(link => link.click());
      expect(command).not.toHaveBeenCalled();
      expect(links().map(link => {
        const { opacity, pointerEvents } = getComputedStyle(link.parentElement!);
        return [link.hasAttribute('href'), link.hasAttribute('role'), canHaveFocus(link), opacity, pointerEvents];
      })).toEqual(Array(3).fill([false, false, false, '0.6', 'none']));
    });
  });

  it('should put the attributes, the classes and the styles of the level where they go', () => {
    const item: MCBreadcrumbItem = {
      label: 'Home', icon: 'pi pi-home', id: 'home', title: 'First page', tabindex: '3', automationId: 'first',
      styleClass: 'a-level', linkClass: 'a-link', iconClass: 'an-icon', labelClass: 'a-label',
      style: { order: 1 }, linkStyle: { order: 2 }, iconStyle: { order: 3 }, labelStyle: { order: 4 },
    };
    show({ ...item, routerLink: '/' }, { ...item, url: '/' }, { ...item, escape: false });
    const parts = links().map(link => [link.parentElement!, link, ...Array.from(link.children) as HTMLElement[]]);
    expect(parts.map(([level, link]) => [level.id, ...['title', 'tabindex', 'data-automationid'].map(name => link.getAttribute(name))]))
      .toEqual(Array(3).fill(['home', 'First page', '3', 'first']));
    expect(parts.map(all => all.map(({ classList, style }) => `${/\ban?-\w+/.exec(classList.value)?.[0]} ${style.order}`)))
      .toEqual(Array(3).fill(['a-level 1', 'a-link 2', 'an-icon 3', 'a-label 4']));
  });

  it('should show the tooltip of the level on the side that it says, or on the right', async () => {
    const tooltip = () => document.querySelector<HTMLElement>('body > mc-tooltip');
    const box = (target: Element) => target.getBoundingClientRect();
    element.style.cssText = 'position: fixed; top: 100px; left: 100px';
    show({ label: 'Ada', tooltipOptions: { tooltipLabel: 'Ada Lovelace', tooltipPosition: 'bottom' } }, { label: 'Roles', tooltipOptions: { tooltipLabel: 'All of them' } }, { label: 'Admin' });
    await fixture.whenStable();

    const [ada, , roles, , admin] = Array.from(element.querySelectorAll('li'));
    ada.dispatchEvent(new Event('mouseenter'));
    expect(tooltip()!.textContent!.trim()).toBe('Ada Lovelace');
    expect(box(tooltip()!.firstElementChild!).top).toBeGreaterThanOrEqual(box(ada).bottom);
    ada.dispatchEvent(new Event('mouseleave'));
    roles.dispatchEvent(new Event('mouseenter'));
    expect(tooltip()!.textContent!.trim()).toBe('All of them');
    expect(box(tooltip()!.firstElementChild!).left).toBeGreaterThanOrEqual(box(roles).right);
    roles.dispatchEvent(new Event('mouseleave'));
    admin.dispatchEvent(new Event('mouseenter'));
    expect(tooltip()).toBeNull();
  });

  describe('look', () => {
    const styles = (target: Element, ...names: string[]) => names.map(name => getComputedStyle(target).getPropertyValue(name));

    beforeEach(() => element.style.setProperty('--p-breadcrumb-transition-duration', '0s'));

    it('should be the same in every application, whatever its styles are', () => {
      element.style.cssText += 'font: italic 700 30px/3 monospace; color: rgb(9, 9, 9)';
      const link = show({ label: 'Home', icon: 'pi pi-home', url: '/' }, { label: 'Users' });
      const [bar, list, arrow] = ['nav', 'ol', 'li:has(svg)'].map(selector => element.querySelector(selector)!);
      const [icon, label] = Array.from(link.children);
      expect(styles(bar, 'background-color', 'padding', 'overflow-x')).toEqual(['rgb(255, 255, 255)', '14px', 'auto']);
      expect(styles(list, 'display', 'gap', 'margin', 'padding', 'list-style-type')).toEqual(['flex', '8px', '0px', '0px', 'none']);
      expect(styles(link, 'display', 'gap', 'color', 'border-radius', 'text-decoration-line')).toEqual(['flex', '8px', 'rgb(100, 116, 139)', '6px', 'none']);
      expect(styles(label, 'font-size', 'font-weight', 'line-height', 'font-family')).toEqual(['14px', '400', '21px', 'monospace']);
      expect(styles(icon, 'color', 'width', 'height')).toEqual(['rgb(148, 163, 184)', '14px', '14px']);
      expect(styles(arrow, 'color')).toEqual(['rgb(148, 163, 184)']);
      expect(styles(arrow.querySelector('svg')!, 'width', 'height')).toEqual(['14px', '14px']);
    });

    it('should show which level has the focus of the keyboard', () => {
      const link = show({ label: 'Home', url: '/' });
      expect(styles(link, 'outline-color')).toEqual(['rgba(0, 0, 0, 0)']);
      link.focus({ focusVisible: true });
      expect(styles(link, 'outline-style', 'outline-width', 'outline-offset', 'outline-color')).toEqual(['solid', '1px', '2px', 'rgb(16, 185, 129)']);
    });

    it('should follow the theme of the application, in general and just for the breadcrumb', () => {
      const link = show({ label: 'Home', url: '/' });
      const bar = element.querySelector('nav')!;
      element.style.setProperty('--p-text-muted-color', 'rgb(1, 2, 3)');
      element.style.setProperty('--p-content-background', 'rgb(4, 5, 6)');
      expect([...styles(link, 'color'), ...styles(bar, 'background-color')]).toEqual(['rgb(1, 2, 3)', 'rgb(4, 5, 6)']);

      element.style.setProperty('--p-breadcrumb-item-color', 'rgb(7, 8, 9)');
      element.style.setProperty('--p-breadcrumb-padding', '1px 2px');
      expect([...styles(link, 'color'), ...styles(bar, 'padding')]).toEqual(['rgb(7, 8, 9)', '1px 2px']);
    });

    it('should let the application change it with a selector like `.page a`, but not by accident', () => {
      const style = document.head.appendChild(document.createElement('style'));
      style.textContent = `
        @layer theme, base, utilities;
        @layer utilities { .hidden { display: none } }
        a, li, nav, ol, span { color: red; font-weight: 900; padding: 9px; text-decoration: underline }
        .page nav { padding: 1px }
        .page a { color: rgb(1, 2, 3) }
        .page .my-link { font-weight: 800 }
        .page .my-icon { color: rgb(4, 5, 6) }`;
      element.classList.add('page');
      const link = show({ label: 'Home', icon: 'pi pi-home', url: '/', linkClass: 'my-link', iconClass: 'my-icon' }, { label: 'Users' });
      const [bar, list] = ['nav', 'ol'].map(selector => element.querySelector(selector)!);
      const changed = [...styles(bar, 'padding'), ...styles(link, 'color', 'font-weight'), ...styles(link.children[0], 'color')];
      const kept = [...styles(list, 'padding'), ...styles(link, 'text-decoration-line'), ...styles(links()[1], 'font-weight')];
      const shown = styles(element, 'display');
      element.classList.add('hidden');
      const hidden = styles(element, 'display');
      style.remove();
      expect([shown, hidden]).toEqual([['block'], ['none']]);
      expect(changed).toEqual(['1px', 'rgb(1, 2, 3)', '800', 'rgb(4, 5, 6)']);
      expect(kept).toEqual(['0px', 'none', '400']);
    });

    it('should not be reached by the classes that an application has for its own things', () => {
      const style = document.createElement('style');
      style.textContent = `.p-breadcrumb, .bg-bar, .p-bar, .hide-scrollbar, .gap-levels, .opacity-disabled, .gap-level, .rounded-level, .text-level-size, .font-level,
        .text-level, .size-level-icon, .text-level-icon, .text-arrow, .size-arrow { visibility: hidden }`;
      fixture.nativeElement.append(style);
      show({ label: 'Home', icon: 'pi pi-home' }, { label: 'Users', disabled: true });
      const parts = Array.from(element.querySelectorAll('nav, ol, li, a, span, svg'));
      expect(parts.map(part => styles(part, 'visibility')[0])).toEqual(Array(11).fill('visible'));
    });

    it('should not make the page wider, nor show a scroll bar, when there are too many levels', () => {
      element.style.width = '200px';
      show(...Array.from({ length: 20 }, () => ({ label: 'Level' })));
      const bar = element.querySelector('nav')!;
      expect(bar.offsetWidth).toBe(200);
      expect(bar.scrollWidth).toBeGreaterThan(200);
      expect(getComputedStyle(bar, '::-webkit-scrollbar').display).toBe('none');
    });
  });
});
