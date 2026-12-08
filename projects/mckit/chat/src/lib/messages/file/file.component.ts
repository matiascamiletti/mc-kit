import { CommonModule } from '@angular/common';
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { MCBaseMessageComponent } from '../base-message.component';

@Component({
  selector: 'mc-message-file',
  imports: [CommonModule],
  templateUrl: './file.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './file.component.css'
})
export class MCMessageFileComponent extends MCBaseMessageComponent {

}
