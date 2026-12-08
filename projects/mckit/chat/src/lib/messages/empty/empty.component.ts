
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { MCBaseMessageComponent } from '../base-message.component';

@Component({
  selector: 'mc-chat-empty',
  imports: [],
  templateUrl: './empty.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './empty.component.css'
})
export class MCChatEmptyComponent extends MCBaseMessageComponent {

}
