import { Injectable, isDevMode } from '@angular/core';
import { Subject } from 'rxjs';
import { MCConfirmation } from '../entities/mc-confirmation';

/**
 * Asks the user before doing something, in the `<mc-confirm-dialog />` of the page. Without one, nobody is asked and nothing
 * is done.
 *
 * It is the same for the whole application. A component that has its own `<mc-confirm-dialog />` can also have its own
 * service, with `providers: [MCConfirmationService]`, so its questions are not shown in the one of the application too.
 */
@Injectable({ providedIn: 'root' })
export class MCConfirmationService {
  private readonly confirmations = new Subject<MCConfirmation>();
  readonly confirmations$ = this.confirmations.asObservable();

  confirm(confirmation: MCConfirmation): void {
    if (isDevMode() && !this.confirmations.observed) {
      console.warn('MCConfirmationService: there is no <mc-confirm-dialog /> in the page to ask the user.');
    }
    this.confirmations.next(confirmation);
  }
}
