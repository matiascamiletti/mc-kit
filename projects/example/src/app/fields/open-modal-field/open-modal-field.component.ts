import { Component, inject, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { IftaTextField, MCFieldComponent, MCFormModalService, MCHttpFormModalService } from '../../../../../mckit/form/src/public-api';

import { ButtonModule } from 'primeng/button';
import { Validators } from '@angular/forms';
import { DialogService, DynamicDialogModule } from 'primeng/dynamicdialog';
import { delay, map, of, Subscription, switchMap } from 'rxjs';

@Component({
  selector: 'app-open-modal-field',
  imports: [ButtonModule, DynamicDialogModule],
  providers: [DialogService, MCHttpFormModalService],
  templateUrl: './open-modal-field.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './open-modal-field.component.scss'
})
export class OpenModalFieldComponent extends MCFieldComponent implements OnDestroy {

  formModalService = inject(MCHttpFormModalService);

  eventSubscription?: Subscription;

  ngOnDestroy(): void {
    this.eventSubscription?.unsubscribe();
  }

  onClick() {
    let dialogRef = this.formModalService.openRight({
      title: 'Test Modal',
      item: { lastname: 'Doe' },
      fields: [
        IftaTextField.init('firstname', 'Firstname', { validators: [Validators.required] }),
        IftaTextField.init('lastname', 'Lastname'),
      ],
      http: (item: any) => {
        return of({})
        .pipe(delay(2000))
        .pipe(map(() => {
          throw 'not implemented';
        }));
      }
    });

    this.eventSubscription = dialogRef
    .pipe(switchMap(formModal => formModal.getEventObs()))
    .subscribe(event => {

      if(event.key == 'saved'){
        alert('Thanks');
      }

    });
  }
}
