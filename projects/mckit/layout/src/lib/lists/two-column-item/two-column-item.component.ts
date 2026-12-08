import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
    selector: 'mc-two-column-item',
    imports: [],
    templateUrl: './two-column-item.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './two-column-item.component.scss'
})
export class MCTwoColumnItemComponent {
  @Input() title?: string|null;
  @Input() subtitle?: string|null;
  @Input() value?: string|null;
}
