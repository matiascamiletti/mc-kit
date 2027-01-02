import { NgComponentOutlet } from '@angular/common';
import {
  afterNextRender, ChangeDetectionStrategy, Component, ComponentRef, inject, Injector, OnInit, signal, Type, viewChild, ViewContainerRef,
} from '@angular/core';
import { MCDialogConfig } from '../../entities/mc-dialog-config';
import { MCDialogRef } from '../../entities/mc-dialog-ref';
import { onRemoved } from '../../helpers/on-removed.helper';
import { MCDialogComponent } from './dialog.component';

/** The dialog that `MCDialogService` opens, with the component of the application inside. */
@Component({
  selector: 'mc-dialog-outlet',
  imports: [MCDialogComponent, NgComponentOutlet],
  template: `
    <mc-dialog [visible]="visible()" (visibleChange)="dialogRef.close()" [header]="config.header" [width]="config.width"
      [position]="config.position ?? 'center'" [closable]="config.closable" [dismissableMask]="config.dismissableMask"
      [panelClass]="config.styleClass" [panelStyle]="config.style" [footer]="config.templates?.footer ? footer : undefined">
      <ng-container #content />
    </mc-dialog>
    <ng-template #footer><ng-container *ngComponentOutlet="config.templates?.footer ?? null" /></ng-template>`,
  // With OnPush, the components of the application that are not OnPush would not be checked.
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class MCDialogOutletComponent implements OnInit {
  protected readonly config = inject(MCDialogConfig);
  protected readonly dialogRef = inject(MCDialogRef);
  private readonly injector = inject(Injector);

  component!: Type<unknown>;
  protected readonly visible = signal(true);
  private readonly content = viewChild.required('content', { read: ViewContainerRef });
  private child?: ComponentRef<unknown>;

  ngOnInit(): void {
    this.child = this.content().createComponent(this.component);
    this.dialogRef.onChildComponentLoaded.next(this.child.instance);
  }

  /** Closes the dialog, and calls `onGone` when it is no longer in the page. */
  close(onGone: () => void): void {
    this.visible.set(false);
    afterNextRender(() => {
      if (this.child) onRemoved(this.child.location.nativeElement, onGone);
      else onGone();
    }, { injector: this.injector });
  }
}
