
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { MCBaseMessageComponent } from '../base-message.component';

@Component({
  selector: 'mc-chat-thinking',
  imports: [],
  templateUrl: './thinking.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './thinking.component.css'
})
export class MCThinkingComponent extends MCBaseMessageComponent {

}
