
import { Component, inject, OnInit, signal, viewChild, ChangeDetectionStrategy } from '@angular/core';
import { MCForm } from '../form/form.component';
import { DialogService, DynamicDialog, DynamicDialogRef } from 'primeng/dynamicdialog';
import { MCConfigForm } from '../../entities/mc-config-form';
import { Subject } from 'rxjs';
import { UntypedFormGroup } from '@angular/forms';
import { MCEventModalForm } from '../../entities/mc-event-modal-form';

@Component({
  selector: 'mc-form-modal',
  imports: [MCForm],
  templateUrl: './form-modal.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './form-modal.component.css'
})
export class MCFormModal implements OnInit {

  formComponent = viewChild(MCForm);

  dialogService = inject(DialogService);
  dialogRef = inject(DynamicDialogRef);

  formConfig = signal<MCConfigForm>(new MCConfigForm());

  ngOnInit(): void {
    this.initForm();
  }

  emitEvent(event: MCEventModalForm) {
    this.formComponent()!.getEventObs().next(event);
  }

  initForm() {
    let instance: DynamicDialog|undefined = this.dialogService.getInstance(this.dialogRef);
    if(instance?.data == undefined){
      this.dialogRef.close();
      return;
    }

    this.formConfig.set(instance.data);
  }

  getFormGroup(): UntypedFormGroup|undefined {
    return this.formComponent()?.formGroup();
  }

  getEventObs(): Subject<MCEventModalForm> {
    return this.formComponent()!.getEventObs();
  }
}
