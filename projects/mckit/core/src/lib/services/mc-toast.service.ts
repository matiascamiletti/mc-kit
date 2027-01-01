import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import { MCToastMessage } from '../entities/mc-toast-message';

/**
 * Shows messages for a few seconds, in the `<mc-toast />` of the page. Without one, nobody sees them.
 *
 * It is the same for the whole application. A component that has its own `<mc-toast />` can also have its own service, with
 * `providers: [MCToastService]`, so its messages are not shown in the one of the application too.
 */
@Injectable({ providedIn: 'root' })
export class MCToastService {
  private readonly messages = new Subject<MCToastMessage>();
  readonly messages$ = this.messages.asObservable();

  add(message: MCToastMessage): void {
    this.messages.next(message);
  }
}
