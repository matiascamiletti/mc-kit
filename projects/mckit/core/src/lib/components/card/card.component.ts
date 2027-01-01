import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** A box with its own background and shadow, for any content, with an optional title and subtitle. */
@Component({
  selector: 'mc-card',
  templateUrl: './card.component.html',
  styleUrl: './card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'mc-card' },
})
export class MCCardComponent {
  /** The title. */
  readonly header = input<string | null>();
  /** The subtitle, under the title. */
  readonly subheader = input<string | null>();
}
