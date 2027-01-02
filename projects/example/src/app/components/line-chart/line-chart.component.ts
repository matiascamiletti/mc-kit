import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

export interface LineChartPoint {
  label: string;
  value: number;
}

const TICKS = 4;

/**
 * A line with the values of a single series. The pointer, or the arrow keys, show the value of each point.
 *
 * Only the line is an SVG, which stretches to the size of its container. The texts and the dot are HTML, so they keep theirs.
 */
@Component({
  selector: 'app-line-chart',
  templateUrl: './line-chart.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './line-chart.component.scss',
})
export class LineChartComponent {
  readonly points = input.required<readonly LineChartPoint[]>();
  /** Name of the chart for screen readers. */
  readonly ariaLabel = input.required<string>();
  /** Text of each value. */
  readonly format = input<(value: number) => string>(String);
  /** Text of each value of the axis, where there is less room. */
  readonly axisFormat = input<(value: number) => string>(String);

  protected readonly activeIndex = signal<number | null>(null);

  private readonly step = computed(() => niceStep(Math.max(0, ...this.points().map(point => point.value)) / TICKS));

  /** From top to bottom, like they are shown. */
  protected readonly ticks = computed(() => Array.from({ length: TICKS + 1 }, (_, i) => (TICKS - i) * this.step()));

  /** Position of each point, in percentages of the chart. */
  protected readonly marks = computed(() => {
    const points = this.points();
    const max = TICKS * this.step();
    return points.map((point, i) => ({
      ...point,
      x: points.length > 1 ? (i / (points.length - 1)) * 100 : 50,
      y: 100 - (point.value / max) * 100,
    }));
  });

  protected readonly line = computed(() => this.marks().map(({ x, y }, i) => `${i ? 'L' : 'M'}${x} ${y}`).join(''));
  protected readonly area = computed(() => {
    const marks = this.marks();
    return marks.length ? `${this.line()}L${marks[marks.length - 1].x} 100L${marks[0].x} 100Z` : '';
  });

  protected readonly active = computed(() => this.marks()[this.activeIndex() ?? -1]);
  /** Without an active point, the dot is in the last one. */
  protected readonly current = computed(() => this.active() ?? this.marks()[this.marks().length - 1]);
  protected readonly currentIndex = computed(() => this.activeIndex() ?? this.points().length - 1);

  protected onPointer(event: PointerEvent): void {
    const { left, width } = (event.currentTarget as HTMLElement).getBoundingClientRect();
    if (width) this.activate(Math.round(((event.clientX - left) / width) * (this.points().length - 1)));
  }

  protected onPointerLeave(event: PointerEvent): void {
    // A finger leaves as soon as it is lifted: the value stays until the chart loses the focus.
    if (event.pointerType === 'mouse') this.activeIndex.set(null);
  }

  protected onFocus(): void {
    this.activate(this.currentIndex());
  }

  protected onBlur(): void {
    this.activeIndex.set(null);
  }

  protected onKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowDown':
        this.activate(this.currentIndex() - 1);
        break;
      case 'ArrowRight':
      case 'ArrowUp':
        this.activate(this.currentIndex() + 1);
        break;
      case 'Home':
        this.activate(0);
        break;
      case 'End':
        this.activate(this.points().length - 1);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  private activate(index: number): void {
    const last = this.points().length - 1;
    if (last >= 0) this.activeIndex.set(Math.min(Math.max(index, 0), last));
  }
}

/** The first round number (1, 2, 2.5 or 5, and their multiples of ten) that is not below the value. */
function niceStep(value: number): number {
  if (value <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 2.5, 5].find(step => step * magnitude >= value) ?? 10) * magnitude;
}
