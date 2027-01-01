import { ChangeDetectionStrategy, Component, computed, input, numberAttribute, ViewEncapsulation } from '@angular/core';

/** A circle that turns while something is loading. */
@Component({
  selector: 'mc-spinner',
  templateUrl: './spinner.component.html',
  styleUrl: './spinner.component.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'progressbar',
    'aria-busy': 'true',
    '[attr.aria-label]': 'ariaLabel()',
  },
})
export class MCSpinnerComponent {
  readonly ariaLabel = input<string>('loading');
  /** Width of the line, when the spinner is 100 wide. */
  readonly strokeWidth = input(4, { transform: numberAttribute });
  /** Color inside the circle. */
  readonly fill = input<string>('none');
  /** How long each turn takes. */
  readonly animationDuration = input<string>('2s');

  /** Half of the line is outside of the radius, and it has to fit in the box. */
  protected readonly radius = computed(() => 50 - this.strokeWidth() / 2);
}
