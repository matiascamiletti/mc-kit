import { afterNextRender, Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { AvatarComponent, MCComponent, MCCoreComponent, MCDropdownMenuComponent, MCDropdownMenuItem } from '@mckit/core';
import { MCAuthenticationService } from '../../services/authentication.service';
import { tap } from 'rxjs';

import { InitialNamePipe } from '../../pipes/initial-name.pipe';
import { MCUser } from '../../entities/mc-user';

@Component({
  selector: 'mc-avatar-with-menu',
  imports: [MCDropdownMenuComponent, AvatarComponent, InitialNamePipe],
  templateUrl: './avatar-with-menu.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './avatar-with-menu.component.scss'
})
export class AvatarWithMenuComponent extends MCCoreComponent {

  authService = inject(MCAuthenticationService);

  user = signal<MCUser|undefined>(undefined);
  items = signal<Array<MCDropdownMenuItem>>([]);

  constructor() {
    super();
    afterNextRender(() => {
      this.loadUser();
    });
  }

  loadMenu() {
    let items = this.component.config.items ?? [];
    if(items.length == 0){
      return;
    }

    items[0].label = `Hi ${this.user()?.firstname}`;
    this.items.set(items);
  }

  loadUser() {
    this.authService.getUser()
    .pipe(tap(user => this.user.set(user)))
    .subscribe(user => this.loadMenu());
  }

  protected openWithKey(event: Event, menu: MCDropdownMenuComponent) {
    // The page would scroll.
    event.preventDefault();
    menu.toggle(event);
  }
}

export class MCAvatarWithMenu extends MCComponent {
  constructor(
    items: Array<MCDropdownMenuItem>
  ) {
    super(AvatarWithMenuComponent);

    this.config = {
      items: items
    };
  }
}
