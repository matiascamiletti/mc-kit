import { Component, inject, OnInit, ChangeDetectionStrategy } from "@angular/core";
import { MCApiRestHttpService } from "../services/api-rest-http.service";
import { MCDialogService } from "../services/mc-dialog.service";
import { MCDialogRef } from "../entities/mc-dialog-ref";
import { Observable, tap } from "rxjs";
import { MCBaseForm } from "../components/mc-base-form";

@Component({
  selector: 'mc-base-http-form-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '',
})
export abstract class MCBaseHttpFormModal<T extends { id?: any }> extends MCBaseForm implements OnInit {
  dialogService = inject(MCDialogService);
  dialogRef = inject(MCDialogRef);

  httpService?: MCApiRestHttpService<T>;

  ngOnInit(): void {
    this.initForm();
    this.initData();
  }

  setItem(item: T): void {
    this.formGroup?.patchValue(item);
  }

  submit(): void {
    if(this.formGroup!.invalid){
      return;
    }

    this.cleanMessages();
    this.sending();

    const item = this.formGroup!.value as T;
    if(item.id){
      this.onSubmit(this.httpService!.update(item));
    } else {
      this.onSubmit(this.httpService!.create(item));
    }
  }

  onSubmit(obs: Observable<T>) {
    obs.pipe(
      this.catchFormError(),
      tap((result) => {
        this.cleanForm();
        this.dialogRef.close(result);
      }),
    )
    .subscribe();
  }

  onClose() {
    this.cleanForm();
    this.dialogRef.close();
  }

  initData() {
    let instance = this.dialogService.getInstance(this.dialogRef);
    if(instance?.data != undefined){
      this.setItem(instance.data);
    }
  }
}
