import { ReplaySubject, Subject } from 'rxjs';

/** A dialog that `MCDialogService` opened. The component inside, and the one of the footer, can inject it. */
export class MCDialogRef<ComponentType = any> {
  private readonly closed = new Subject<any>();
  /** Emits once, with the result, when it starts to close. Without a result when the user closes it. */
  readonly onClose = this.closed.asObservable();
  /** Gives the component inside as soon as it is created, before its `ngOnInit`. */
  readonly onChildComponentLoaded: Subject<ComponentType> = new ReplaySubject<ComponentType>(1);

  close(result?: any): void {
    this.closed.next(result);
    this.closed.complete();
  }
}
