import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { MCMessageChat } from '../entities/message';

@Component({
    selector: 'mc-base-message',
    changeDetection: ChangeDetectionStrategy.Eager,
    template: ''
})
export class MCBaseMessageComponent {
    message = input.required<MCMessageChat>();
}
