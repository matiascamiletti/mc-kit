import { CommonModule } from '@angular/common';
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { MCBaseMessageComponent } from '../base-message.component';

@Component({
  selector: 'mc-message-audio',
  imports: [CommonModule],
  templateUrl: './audio.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './audio.component.css'
})
export class MCMessageAudioComponent extends MCBaseMessageComponent {

}
