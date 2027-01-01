import { Component, inject, OnDestroy, OnInit, signal, WritableSignal, ChangeDetectionStrategy } from '@angular/core';
import { DialogService, DynamicDialog, DynamicDialogRef } from 'primeng/dynamicdialog';
import { MCFormModal } from '../form-modal/form-modal.component';

import { UntypedFormGroup } from '@angular/forms';
import { Subject, Subscription, take } from 'rxjs';
import { MCEventModalForm } from '../../entities/mc-event-modal-form';

@Component({
  selector: 'mc-footer-modal-form',
  templateUrl: './footer-modal-form.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './footer-modal-form.component.css'
})
export class MCFooterModalForm implements OnInit, OnDestroy {

  dialogService = inject(DialogService);
  dialogRef = inject(DynamicDialogRef<MCFormModal>);

  isLoading = signal<boolean>(false);

  group?: WritableSignal<UntypedFormGroup|undefined>;

  eventObs?: Subject<MCEventModalForm>;

  eventSubscription?: Subscription;

  ngOnInit(): void {
    this.initConfig();
  }

  ngOnDestroy(): void {
    this.eventSubscription?.unsubscribe();
  }

  onClickCancel() {
    this.eventObs?.next(MCEventModalForm.init('close'));
    this.dialogRef.close();
  }

  onClickSubmit() {
    // A second click can arrive before the page turns the button off: the form is sent only once.
    if (this.isLoading()) {
      return;
    }

    this.isLoading.set(true);

    let event = new MCEventModalForm();
    event.key = 'submit';
    event.dialog = this.dialogRef;
    if(this.group != undefined){
      event.content = this.group()?.value;
    }

    this.eventObs?.next(event);
  }

  initConfig() {
    let instance: DynamicDialog|undefined = this.dialogService.getInstance(this.dialogRef);
    if(instance?.data == undefined){
      this.dialogRef.close();
      return;
    }

    this.dialogRef.onChildComponentLoaded
    .pipe(take(1))
    .subscribe((comp) => {
      this.group = comp.formComponent()?.formGroup;
      this.eventObs = comp.getEventObs();
      this.initObs();
    });
  }

  initObs() {
    this.eventSubscription = this.eventObs?.subscribe(event => {
      if(event.key == 'stop-loading') {
        this.isLoading.set(false);
      }
    });
  }
}
