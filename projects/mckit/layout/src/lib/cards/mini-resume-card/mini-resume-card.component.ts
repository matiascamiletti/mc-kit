import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { MCCardComponent } from '@mckit/core';

@Component({
    selector: 'mc-mini-resume-card',
    imports: [MCCardComponent],
    templateUrl: './mini-resume-card.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './mini-resume-card.component.scss'
})
export class MCMiniResumeCard {
  @Input() title?: string|null;
  @Input() subtitle?: string|null;
  @Input() value?: string|null;
}
