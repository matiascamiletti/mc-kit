import { ApplicationRef, createComponent, DOCUMENT, EnvironmentInjector, inject, Injectable, Injector, Type } from '@angular/core';
import { MCDialogOutletComponent } from '../components/dialog/dialog-outlet.component';
import { MCDialogConfig } from '../entities/mc-dialog-config';
import { MCDialogRef } from '../entities/mc-dialog-ref';

/**
 * Opens a component in a dialog.
 *
 * It is the same for the whole application. A component can also have its own, with `providers: [MCDialogService]`, so what
 * it opens can inject what that component provides.
 */
@Injectable({ providedIn: 'root' })
export class MCDialogService {
  private readonly appRef = inject(ApplicationRef);
  private readonly document = inject(DOCUMENT);
  private readonly environmentInjector = inject(EnvironmentInjector);
  private readonly injector = inject(Injector);
  private readonly configs = new Map<MCDialogRef, MCDialogConfig>();

  open<T, DataType = any>(component: Type<T>, config: MCDialogConfig<DataType> = {}): MCDialogRef<T> {
    const dialogRef = new MCDialogRef<T>();
    const outlet = createComponent(MCDialogOutletComponent, {
      environmentInjector: this.environmentInjector,
      elementInjector: Injector.create({
        parent: this.injector,
        providers: [{ provide: MCDialogRef, useValue: dialogRef }, { provide: MCDialogConfig, useValue: config }],
      }),
    });
    outlet.instance.component = component;
    outlet.onDestroy(() => this.configs.delete(dialogRef));
    this.configs.set(dialogRef, config);
    dialogRef.onClose.subscribe(() => outlet.instance.close(() => outlet.destroy()));

    this.document.body.appendChild(outlet.location.nativeElement);
    this.appRef.attachView(outlet.hostView);
    return dialogRef;
  }

  /** What the dialog was opened with, like its `data`, or `undefined` if it is no longer open. */
  getInstance(dialogRef: MCDialogRef): MCDialogConfig | undefined {
    return this.configs.get(dialogRef);
  }
}
