import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LineChartComponent } from './line-chart.component';

describe('LineChartComponent', () => {
  let fixture: ComponentFixture<LineChartComponent>;
  let element: HTMLElement;

  const chart = () => element.querySelector<HTMLElement>('[role="slider"]')!;
  const tooltip = () => element.querySelector('.line-chart-tooltip')?.textContent?.trim();
  const send = (event: Event) => {
    chart().dispatchEvent(event);
    fixture.detectChanges();
  };
  const press = (key: string) => send(new KeyboardEvent('keydown', { key, cancelable: true }));
  const point = (type: string, ratio: number, pointerType = 'mouse') => {
    const { left, width } = chart().getBoundingClientRect();
    send(new PointerEvent(type, { clientX: left + width * ratio, pointerType }));
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [LineChartComponent] }).compileComponents();

    fixture = TestBed.createComponent(LineChartComponent);
    fixture.componentRef.setInput('ariaLabel', 'Sales');
    fixture.componentRef.setInput('format', (value: number) => `$${value}`);
    fixture.componentRef.setInput('points', [
      { label: 'Jan', value: 0 },
      { label: 'Feb', value: 70 },
      { label: 'Mar', value: 35 },
    ]);
    fixture.detectChanges();
    element = fixture.nativeElement;
  });

  it('should draw the line over an axis with round numbers that starts at zero', () => {
    const axis = [...element.querySelectorAll('.tabular-nums span')].map(tick => tick.textContent);

    expect(axis).toEqual(['80', '60', '40', '20', '0']);
    expect(element.querySelectorAll('path')[1].getAttribute('d')).toBe('M0 100L50 12.5L100 56.25');
  });

  it('should show the value of the point closest to the mouse, until it leaves', () => {
    expect(tooltip()).toBeUndefined();

    point('pointermove', 0.6);
    expect(tooltip()).toContain('$70');
    expect(tooltip()).toContain('Feb');

    point('pointerleave', 0.6);
    expect(tooltip()).toBeUndefined();
  });

  it('should keep the value after a touch, until the focus is lost', () => {
    point('pointerdown', 0.5, 'touch');
    point('pointerleave', 0.5, 'touch');
    expect(tooltip()).toContain('$70');

    send(new FocusEvent('blur'));
    expect(tooltip()).toBeUndefined();
  });

  it('should go over the points with the keyboard', () => {
    send(new FocusEvent('focus'));
    expect(chart().getAttribute('aria-valuetext')).toBe('Mar: $35');

    press('ArrowLeft');
    expect(chart().getAttribute('aria-valuetext')).toBe('Feb: $70');

    press('Home');
    press('ArrowLeft');
    expect(chart().getAttribute('aria-valuetext')).toBe('Jan: $0');

    press('End');
    press('ArrowRight');
    expect(chart().getAttribute('aria-valuetext')).toBe('Mar: $35');
  });

  it('should not fail without points', () => {
    fixture.componentRef.setInput('points', []);
    fixture.detectChanges();
    send(new FocusEvent('focus'));

    expect(tooltip()).toBeUndefined();
    expect(element.innerHTML).not.toContain('NaN');
  });
});
