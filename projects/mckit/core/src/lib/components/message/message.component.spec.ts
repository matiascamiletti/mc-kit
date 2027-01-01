import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCMessage } from '../../entities/mc-message';
import { MCMessageComponent } from './message.component';

@Component({
  imports: [MCMessageComponent],
  template: '@if (visible()) { <mc-message [severity]="severity()">Wrong <b>password</b></mc-message> }',
})
class TestMessageHostComponent {
  readonly visible = signal(true);
  readonly severity = signal<MCMessage['severity']>(undefined);
}

describe('MCMessageComponent', () => {
  let fixture: ComponentFixture<TestMessageHostComponent>;

  const message = () => (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('mc-message')!;
  const look = () => {
    const { backgroundColor, outlineColor, color } = getComputedStyle(message());
    return [backgroundColor, outlineColor, color];
  };
  const show = (severity: MCMessage['severity']) => {
    fixture.componentInstance.severity.set(severity);
    fixture.detectChanges();
  };
  const colors = (severity: MCMessage['severity']) => {
    show(severity);
    return look();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(TestMessageHostComponent);
    fixture.detectChanges();
  });

  it('should show its content', () => {
    expect(message().textContent?.trim()).toBe('Wrong password');
    expect(message().querySelector('b')).not.toBeNull();
  });

  it('should be announced by screen readers, and the errors at once', () => {
    const announced = (['error', 'warn', 'success', undefined] as const).map(severity => {
      show(severity);
      return [message().getAttribute('role'), message().getAttribute('aria-live')];
    });
    expect(announced).toEqual([['alert', 'assertive'], ['alert', 'polite'], ['alert', 'polite'], ['alert', 'polite']]);
  });

  it('should have the colors of each severity without the theme of the application', () => {
    fixture.nativeElement.style.colorScheme = 'light';
    expect(colors('success')).toEqual(['color(srgb 0.941176 0.992157 0.956863 / 0.95)', 'rgb(187, 247, 208)', 'rgb(22, 163, 74)']);
    expect(colors('info')).toEqual(['color(srgb 0.937255 0.964706 1 / 0.95)', 'rgb(191, 219, 254)', 'rgb(37, 99, 235)']);
    expect(colors('warn')).toEqual(['color(srgb 0.996078 0.988235 0.909804 / 0.95)', 'rgb(254, 240, 138)', 'rgb(202, 138, 4)']);
    expect(colors('error')).toEqual(['color(srgb 0.996078 0.94902 0.94902 / 0.95)', 'rgb(254, 202, 202)', 'rgb(220, 38, 38)']);
    expect(colors('secondary')).toEqual(['rgb(241, 245, 249)', 'rgb(226, 232, 240)', 'rgb(71, 85, 105)']);
    expect(colors('contrast')).toEqual(['rgb(15, 23, 42)', 'rgb(2, 6, 23)', 'rgb(248, 250, 252)']);
  });

  it('should have a dark version', () => {
    fixture.nativeElement.style.colorScheme = 'dark';
    expect(colors('success')).toEqual(['color(srgb 0.133333 0.772549 0.368627 / 0.16)', 'color(srgb 0.0823529 0.501961 0.239216 / 0.36)', 'rgb(34, 197, 94)']);
    expect(colors('info')).toEqual(['color(srgb 0.231373 0.509804 0.964706 / 0.16)', 'color(srgb 0.113725 0.305882 0.847059 / 0.36)', 'rgb(59, 130, 246)']);
    expect(colors('warn')).toEqual(['color(srgb 0.917647 0.701961 0.0313726 / 0.16)', 'color(srgb 0.631373 0.384314 0.027451 / 0.36)', 'rgb(234, 179, 8)']);
    expect(colors('error')).toEqual(['color(srgb 0.937255 0.266667 0.266667 / 0.16)', 'color(srgb 0.72549 0.109804 0.109804 / 0.36)', 'rgb(239, 68, 68)']);
    expect(colors('secondary')).toEqual(['rgb(39, 39, 42)', 'rgb(63, 63, 70)', 'rgb(212, 212, 216)']);
    expect(colors('contrast')).toEqual(['rgb(255, 255, 255)', 'rgb(244, 244, 245)', 'rgb(9, 9, 11)']);
  });

  it('should be of info without a severity', () => {
    const info = colors('info');
    expect(colors(undefined)).toEqual(info);
    expect(colors(null)).toEqual(info);
  });

  it('should have its sizes without the styles of the application', () => {
    const { borderRadius, outlineWidth, outlineStyle, boxShadow } = getComputedStyle(message());
    expect([borderRadius, outlineWidth, outlineStyle]).toEqual(['6px', '1px', 'solid']);
    expect(boxShadow).not.toBe('none');

    const { fontSize, fontWeight, lineHeight, padding } = getComputedStyle(message().querySelector('.mc-message-text')!);
    expect([fontSize, fontWeight, lineHeight, padding]).toEqual(['14px', '500', '21px', '6px 10px']);
  });

  it('should follow the theme of the application', () => {
    fixture.nativeElement.style.cssText = '--p-red-600: rgb(1, 2, 3); --p-message-error-background: rgb(4, 5, 6); --p-content-border-radius: 3px;';
    const [background, , color] = colors('error');
    expect([background, color, getComputedStyle(message()).borderRadius]).toEqual(['rgb(4, 5, 6)', 'rgb(1, 2, 3)', '3px']);
  });

  it('should let the CSS of the application change it', () => {
    fixture.nativeElement.classList.add('my-page');
    const css = document.head.appendChild(document.createElement('style'));
    css.textContent = '.my-page .mc-message { background: rgb(7, 8, 9); border-radius: 20px; }';
    const [background] = colors('error');
    const { borderRadius } = getComputedStyle(message());
    css.remove();

    expect([background, borderRadius]).toEqual(['rgb(7, 8, 9)', '20px']);
  });

  it('should go away', async () => {
    fixture.componentInstance.visible.set(false);
    fixture.detectChanges();
    await new Promise(resolve => setTimeout(resolve, 400));
    expect(message()).toBeNull();
  });
});
