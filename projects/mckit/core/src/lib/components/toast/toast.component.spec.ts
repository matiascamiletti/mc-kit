import { ChangeDetectionStrategy, Component, PLATFORM_ID, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCToastMessage } from '../../entities/mc-toast-message';
import { MCToastService } from '../../services/mc-toast.service';
import { MCToastComponent } from './toast.component';

@Component({
  imports: [MCToastComponent],
  template: '@if (shown()) { <mc-toast /> }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Page {
  readonly shown = signal(true);
}

describe('MCToastComponent', () => {
  let fixture: ComponentFixture<Page>;

  const toast = (): HTMLElement => fixture.nativeElement.querySelector('mc-toast');
  const messages = () => Array.from(toast().querySelectorAll<HTMLElement>('mc-toast-message'));
  /** The title of each message, from the oldest to the newest. */
  const titles = () => messages().map(message => message.querySelector('[role=alert]')!.firstElementChild!.textContent);
  const closeButton = (message: HTMLElement) => message.querySelector('button')!;
  const wait = (time: number) => new Promise(resolve => setTimeout(resolve, time));
  /** Lets the browser measure the messages, and then puts them in their place. */
  const settle = async () => {
    fixture.detectChanges();
    await wait(50);
    fixture.detectChanges();
  };
  const show = async (...list: MCToastMessage[]) => {
    list.forEach(message => TestBed.inject(MCToastService).add(message));
    await settle();
  };
  const point = async (type: 'mouseenter' | 'mouseleave') => {
    toast().dispatchEvent(new MouseEvent(type));
    await settle();
  };
  const style = (element: Element) => getComputedStyle(element);

  beforeEach(() => {
    fixture = TestBed.createComponent(Page);
    // The tests do not wait for the transitions.
    const rule = document.createElement('style');
    rule.textContent = 'mc-toast mc-toast-message, mc-toast mc-toast-message button { transition: none !important }';
    fixture.nativeElement.append(rule);
    fixture.detectChanges();
  });

  describe('messages', () => {
    it('should have a title, a text, an icon and a button to close them', async () => {
      await show({ severity: 'error', summary: 'An error has occurred', detail: 'Not found' });
      const [message] = messages();
      expect(Array.from(message.querySelector('[role=alert]')!.children, ({ textContent }) => textContent)).toEqual(['An error has occurred', 'Not found']);
      expect(message.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
      expect([closeButton(message).type, closeButton(message).getAttribute('aria-label')]).toEqual(['button', 'Close']);
    });

    it('should be announced by screen readers, without the button', async () => {
      await show({ detail: 'Saved' });
      const alert = messages()[0].querySelector('[role=alert]')!;
      expect(alert.getAttribute('aria-atomic')).toBe('true');
      expect(alert.querySelector('button')).toBeNull();
    });

    it('should not take the focus', async () => {
      const field = fixture.nativeElement.appendChild(document.createElement('input'));
      field.focus();
      await show({ detail: 'Saved' });
      expect(document.activeElement).toBe(field);
    });

    it('should go away with their button', async () => {
      await show({ summary: 'One' }, { summary: 'Two' });
      closeButton(messages()[1]).click();
      await settle();
      expect(titles()).toEqual(['One']);
    });

    it('should be lost when the page has no toast, instead of being shown later', async () => {
      fixture.componentInstance.shown.set(false);
      await show({ detail: 'Lost' });
      fixture.componentInstance.shown.set(true);
      await settle();
      expect(messages()).toEqual([]);
    });

    it('should only reach the toast that has the same service', async () => {
      await show({ detail: 'Saved' });
      const other = TestBed.runInInjectionContext(() => new MCToastService());
      other.add({ detail: 'For another one' });
      await settle();
      expect(messages().length).toBe(1);
    });
  });

  describe('time', () => {
    const advance = (time: number) => {
      jasmine.clock().tick(time);
      fixture.detectChanges();
    };
    const add = (message: MCToastMessage) => {
      TestBed.inject(MCToastService).add(message);
      fixture.detectChanges();
    };
    const move = (type: string) => {
      toast().dispatchEvent(new Event(type));
      fixture.detectChanges();
    };

    beforeEach(() => jasmine.clock().install().mockDate());
    afterEach(() => jasmine.clock().uninstall());

    it('should be 3 seconds', () => {
      add({ detail: 'Saved' });
      advance(2999);
      expect(messages().length).toBe(1);
      advance(1);
      expect(messages().length).toBe(0);
    });

    it('should be the one of the message when it has its own', () => {
      add({ detail: 'Saved', life: 500 });
      advance(499);
      expect(messages().length).toBe(1);
      advance(1);
      expect(messages().length).toBe(0);
    });

    it('should not start again when another message comes', () => {
      add({ summary: 'One' });
      advance(2000);
      add({ summary: 'Two' });
      advance(1000);
      expect(titles()).toEqual(['Two']);
    });

    [['mouseenter', 'mouseleave'], ['focusin', 'focusout']].forEach(([start, end]) => {
      it(`should stop on ${start} and go on from there on ${end}`, () => {
        add({ detail: 'Saved' });
        advance(1000);
        move(start);
        advance(60_000);
        expect(messages().length).toBe(1);
        move(end);
        advance(1999);
        expect(messages().length).toBe(1);
        advance(1);
        expect(messages().length).toBe(0);
      });
    });

    it('should go by for the next messages after one is closed with a finger or the keyboard, which never leave', () => {
      add({ detail: 'One' });
      move('mouseenter');
      move('focusin');
      closeButton(messages()[0]).click();
      fixture.detectChanges();
      add({ detail: 'Two' });
      advance(3000);
      expect(messages().length).toBe(0);
    });
  });

  describe('place', () => {
    const box = (element: Element) => element.getBoundingClientRect();

    it('should be the top right corner of the screen, even inside of a dialog that moves or cuts what it contains', async () => {
      fixture.nativeElement.style.cssText = 'position: fixed; top: 200px; left: 50px; width: 100px; height: 50px; overflow: hidden; transform: scale(1)';
      await show({ detail: 'Saved' });
      const { top, right, width } = box(messages()[0]);
      expect([top, document.documentElement.clientWidth - right, width]).toEqual([20, 20, 300]);
    });

    it('should be above everything, and also above what was opened after the last message', async () => {
      const isOnTop = () => {
        const { left, top } = box(messages()[0]);
        return messages()[0].contains(document.elementFromPoint(left + 20, top + 20));
      };
      const cover = fixture.nativeElement.appendChild(document.createElement('div'));
      cover.style.cssText = 'position: fixed; inset: 0; z-index: 2147483647';
      await show({ detail: 'One' });
      expect(isOnTop()).withContext('z-index').toBeTrue();
      closeButton(messages()[0]).click();
      await settle();

      const dialog = fixture.nativeElement.appendChild(document.createElement('dialog'));
      dialog.style.cssText = 'position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none';
      dialog.popover = 'manual';
      dialog.showPopover();
      await show({ detail: 'Two' });
      expect(isOnTop()).withContext('top layer').toBeTrue();
    });

    it('should not cover the page when there are no messages', async () => {
      await show({ detail: 'Saved' });
      closeButton(messages()[0]).click();
      await settle();
      expect(box(toast()).height).toBe(0);
    });

    it('should stack the messages, with the newest one in front and only three of them in sight', async () => {
      await show({ summary: 'One' }, { summary: 'Two', detail: 'A\nlong\ntext' }, { summary: 'Three' }, { summary: 'Four' });
      const [one, two, three, four] = messages();
      expect(messages().map(message => style(message).visibility)).toEqual(['hidden', 'visible', 'visible', 'visible']);
      expect([two, three, four].map(message => Math.round(box(message).width))).toEqual([270, 285, 300]);
      // Each one shows a little below the next one, as tall as the first one even with a longer text.
      expect(box(two).bottom).toBeGreaterThan(box(three).bottom);
      expect(box(three).bottom).toBeGreaterThan(box(four).bottom);
      expect(box(two).height).toBeCloseTo(box(four).height * 0.9, 1);
      expect(style(one).opacity).toBe('0');
    });

    it('should spread them out under the pointer, each one with its whole text', async () => {
      await show({ summary: 'One', detail: 'A\nlong\ntext' }, { summary: 'Two' });
      await point('mouseenter');
      const [one, two] = messages();
      expect(box(two).top).toBe(20);
      expect(box(one).top).toBeCloseTo(box(two).bottom + 8, 1);
      expect(box(one).height - box(two).height).toBeCloseTo(3 * 18, 0);
      // From one to the other, the pointer never leaves them.
      expect(toast().contains(document.elementFromPoint(box(two).left + 50, box(two).bottom + 4))).toBeTrue();

      await point('mouseleave');
      expect(box(one).width).toBeCloseTo(285, 1);
    });
  });

  describe('look', () => {
    const colors = async (severity?: MCToastMessage['severity']) => {
      await show({ severity, summary: 'Title', detail: 'Text' });
      const message = messages().at(-1)!;
      const { backgroundColor, borderTopColor, color } = style(message);
      return [backgroundColor, borderTopColor, color, style(message.querySelector('[role=alert]')!.lastElementChild!).color];
    };

    it('should be the one of its severity', async () => {
      expect(await colors('success')).toEqual(['color(srgb 0.941176 0.992157 0.956863 / 0.95)', 'rgb(187, 247, 208)', 'rgb(22, 163, 74)', 'rgb(51, 65, 85)']);
      expect(await colors('info')).toEqual(['color(srgb 0.937255 0.964706 1 / 0.95)', 'rgb(191, 219, 254)', 'rgb(37, 99, 235)', 'rgb(51, 65, 85)']);
      expect(await colors('warn')).toEqual(['color(srgb 0.996078 0.988235 0.909804 / 0.95)', 'rgb(254, 240, 138)', 'rgb(202, 138, 4)', 'rgb(51, 65, 85)']);
      expect(await colors('error')).toEqual(['color(srgb 0.996078 0.94902 0.94902 / 0.95)', 'rgb(254, 202, 202)', 'rgb(220, 38, 38)', 'rgb(51, 65, 85)']);
      expect(await colors()).withContext('without severity').toEqual(await colors('info'));
    });

    it('should have a dark version', async () => {
      fixture.nativeElement.style.colorScheme = 'dark';
      expect(await colors('error')).toEqual(['color(srgb 0.937255 0.266667 0.266667 / 0.16)', 'color(srgb 0.72549 0.109804 0.109804 / 0.36)', 'rgb(239, 68, 68)', 'rgb(255, 255, 255)']);
    });

    it('should have its sizes, even without the styles of the application', async () => {
      await show({ summary: 'Title', detail: 'Text' });
      const [title, text] = Array.from(messages()[0].querySelector('[role=alert]')!.children, style);
      expect([title.fontSize, title.fontWeight, title.lineHeight, text.fontSize, text.fontWeight, text.lineHeight]).toEqual(['14px', '500', '21px', '12px', '500', '18px']);
      const { borderTopWidth, borderTopLeftRadius } = style(messages()[0]);
      expect([borderTopWidth, borderTopLeftRadius]).toEqual(['1px', '6px']);
    });

    it('should follow the theme of the application', async () => {
      fixture.nativeElement.style.cssText = '--p-red-600: rgb(1, 2, 3); --p-toast-error-background: rgb(4, 5, 6); --p-toast-width: 200px';
      const [background, , color] = await colors('error');
      expect([background, color]).toEqual(['rgb(4, 5, 6)', 'rgb(1, 2, 3)']);
      expect(style(messages()[0]).width).toBe('200px');
    });

    it('should show which button has the focus of the keyboard', async () => {
      await show({ severity: 'error', detail: 'Text' });
      const button = closeButton(messages()[0]);
      button.focus({ focusVisible: true } as FocusOptions);
      const { outlineStyle, outlineWidth, outlineOffset, outlineColor } = style(button);
      expect([outlineStyle, outlineWidth, outlineOffset, outlineColor]).toEqual(['solid', '1px', '2px', 'rgb(220, 38, 38)']);
    });
  });
});

describe('MCToastComponent on the server', () => {
  it('should not show messages, so their time does not hold the page', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const fixture = TestBed.createComponent(Page);
    fixture.detectChanges();
    TestBed.inject(MCToastService).add({ detail: 'Saved' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('mc-toast-message')).toBeNull();
  });
});
