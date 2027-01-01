import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { NavigationEnd, provideRouter, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { MCSidebarService } from '@mckit/layout-core';
import { MCLayoutAI } from './layout-ai.component';

describe('MCLayoutAI', () => {
  let component: MCLayoutAI;
  let fixture: ComponentFixture<MCLayoutAI>;
  let sidebarService: MCSidebarService;
  let routerEvents: Subject<any>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MCLayoutAI],
      providers: [provideRouter([])],
    }).compileComponents();

    sidebarService = TestBed.inject(MCSidebarService);
    routerEvents = TestBed.inject(Router).events as unknown as Subject<any>;
    fixture = TestBed.createComponent(MCLayoutAI);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and initialize with welcome assistant message', () => {
    expect(component).toBeTruthy();
    expect(component.messages().length).toBe(1);
    expect(component.messages()[0].role).toBe('assistant');
  });

  it('should toggle and close sidebar', () => {
    sidebarService.isOpen.set(true);
    component.closeSidebar();
    expect(sidebarService.isOpen()).toBeFalse();

    component.toggleSidebar();
    expect(sidebarService.isOpen()).toBeTrue();
  });

  it('should name the button of the sidebar, and show its name below it', () => {
    const button: HTMLElement = fixture.nativeElement.querySelector('header button');
    expect(button.getAttribute('aria-label')).toBe('Toggle sidebar');
    button.dispatchEvent(new Event('mouseenter'));
    const tooltip = document.querySelector('body > mc-tooltip > [role="tooltip"]')!;
    expect(tooltip.textContent).toBe('Toggle sidebar');
    expect(tooltip.getBoundingClientRect().top).toBeGreaterThanOrEqual(button.getBoundingClientRect().bottom);
    button.dispatchEvent(new Event('mouseleave'));
    expect(document.querySelector('body > mc-tooltip')).toBeNull();
  });

  it('should toggle chat minimized state', () => {
    component.isChatMinimized.set(false);
    component.toggleChat();
    expect(component.isChatMinimized()).toBeTrue();

    component.toggleChat();
    expect(component.isChatMinimized()).toBeFalse();
    expect(component.isChatOpen()).toBeTrue();
  });

  it('should update currentSection when NavigationEnd fires', () => {
    routerEvents.next(new NavigationEnd(1, '/admin/user-settings', '/admin/user-settings'));
    expect(component.currentSection()).toBe('User Settings');
    expect(component.chatContextLabel()).toBe('User Settings');
  });

  it('should send user message and receive simulated assistant reply', fakeAsync(() => {
    const initialCount = component.messages().length;
    component.chatInput = 'Hello AI';
    component.sendMessage();

    expect(component.chatInput).toBe('');
    expect(component.messages().length).toBe(initialCount + 1);
    expect(component.messages()[initialCount].content).toBe('Hello AI');
    expect(component.messages()[initialCount].role).toBe('user');

    tick(600);
    expect(component.messages().length).toBe(initialCount + 2);
    expect(component.messages()[initialCount + 1].role).toBe('assistant');
  }));

  describe('buttons', () => {
    const element = (): HTMLElement => fixture.nativeElement;
    const button = (name: string): HTMLButtonElement => element().querySelector(`button[aria-label="${name}"]`)!;
    const icon = (name: string): string => button(name).querySelector('.mc-button-icon[aria-hidden="true"]')!.className;

    beforeEach(() => {
      component.isChatMinimized.set(false);
      fixture.detectChanges();
    });

    it('should be plain HTML, each one with its name and its icon', () => {
      const names = Array.from(element().querySelectorAll('button'), (target) => target.getAttribute('aria-label'));

      expect(element().querySelector('p-button')).toBeNull();
      expect(names).toEqual(['Toggle sidebar', 'Close menu', 'Minimize chat', 'Send']);
      expect(names.map((name) => button(name!).type)).toEqual(['button', 'button', 'button', 'button']);
      expect(names.map((name) => icon(name!))).toEqual(['bars', 'times', 'chevron-down', 'send'].map((name) => `mc-button-icon pi pi-${name}`));
    });

    it('should open and close the sidebar', () => {
      sidebarService.isOpen.set(false);

      button('Toggle sidebar').click();
      expect(sidebarService.isOpen()).toBeTrue();

      button('Close menu').click();
      expect(sidebarService.isOpen()).toBeFalse();
    });

    it('should minimize and expand the chat only once per click, although its header does it too', () => {
      button('Minimize chat').click();
      fixture.detectChanges();
      expect(component.isChatMinimized()).toBeTrue();
      expect(icon('Expand chat')).toBe('mc-button-icon pi pi-chevron-up');

      button('Expand chat').click();
      fixture.detectChanges();
      expect(component.isChatMinimized()).toBeFalse();
      expect(button('Minimize chat')).not.toBeNull();
    });

    it('should send the message only when there is one', () => {
      expect(button('Send').disabled).toBeTrue();

      const input: HTMLInputElement = element().querySelector('.mc-ai-chat-input-area input')!;
      input.value = 'Hello AI';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(button('Send').disabled).toBeFalse();

      button('Send').click();
      fixture.detectChanges();
      expect(component.messages().at(-1)!.content).toBe('Hello AI');
      expect(button('Send').disabled).toBeTrue();
    });

    it('should bring their own look, without the theme and the Tailwind of the application', () => {
      element().style.cssText = '--p-button-transition-duration: 0s; color-scheme: light;';
      const look = (name: string): string[] => {
        const { backgroundColor, borderRadius, color, height, width } = getComputedStyle(button(name));
        return [backgroundColor, color, width, height, borderRadius];
      };

      expect(look('Toggle sidebar')).toEqual(['rgba(0, 0, 0, 0)', 'rgb(100, 116, 139)', '36px', '36px', '50%']);
      expect(look('Minimize chat')).toEqual(['rgba(0, 0, 0, 0)', 'rgb(100, 116, 139)', '28px', '28px', '50%']);
      expect(look('Send')).toEqual(['rgb(16, 185, 129)', 'rgb(255, 255, 255)', '36px', '36px', '50%']);
    });
  });

  it('should have the text field of MC Kit', () => {
    component.isChatMinimized.set(false);
    fixture.detectChanges();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input.mc-input-text');
    const { borderTopWidth, paddingLeft } = getComputedStyle(input);

    expect(fixture.nativeElement.querySelector('.p-inputtext')).toBeNull();
    expect([borderTopWidth, paddingLeft]).toEqual(['1px', '10px']);
  });
});
