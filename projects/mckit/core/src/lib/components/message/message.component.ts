import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MCMessage } from '../../entities/mc-message';

/** A notice that stays in the page, like the error of a form. For one that goes away by itself, see `MCToastService`. */
@Component({
  selector: 'mc-message',
  templateUrl: './message.component.html',
  styleUrl: './message.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'styleClass()',
    // Screen readers say it when it appears. An error does not wait for them to finish what they are saying.
    role: 'alert',
    '[attr.aria-live]': "severity() === 'error' ? 'assertive' : 'polite'",
    'animate.enter': 'mc-message-enter',
    'animate.leave': 'mc-message-leave',
  },
})
export class MCMessageComponent {
  /** Its color: `info`, unless another one is chosen. */
  readonly severity = input<MCMessage['severity']>();

  protected readonly styleClass = computed(() => `mc-message mc-message-${this.severity() ?? 'info'}`);
}
