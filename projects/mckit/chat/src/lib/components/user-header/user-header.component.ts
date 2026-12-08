
import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { AvatarModule } from 'primeng/avatar';
import { MCUserChat } from '../../entities/user';

@Component({
  selector: 'mc-user-header-chat',
  imports: [AvatarModule],
  templateUrl: './user-header.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './user-header.component.css'
})
export class MCUserHeaderChatComponent {
  user = input.required<MCUserChat>();

  getInitials(): string {
    const initials = ((this.user().firstname?.charAt(0) ?? '') + (this.user().lastname?.charAt(0) ?? '')).toUpperCase();
    return initials ? initials : 'A1';
  }
}
