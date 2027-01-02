import { inject, Injectable } from '@angular/core';
import { MCDialogRef, MCDialogService } from '@mckit/core';
import { MCConfigForm } from '../entities/mc-config-form';
import { MCFormModal } from '../components/form-modal/form-modal.component';
import { MCFooterModalForm } from '../components/footer-modal-form/footer-modal-form.component';
import { Observable } from 'rxjs';
import { MCConfigModalForm } from '../entities/mc-config-modal-form';
import { MCFooterWithDeleteModalForm } from '../components/footer-with-delete-modal-form/footer-with-delete-modal-form.component';



@Injectable({
  providedIn: 'root',
})
export class MCFormModalService {

  dialogService = inject(MCDialogService);

  open(config: MCConfigModalForm, withDelete?: boolean): Observable<MCFormModal> {
    let dialog: MCDialogRef<MCFormModal> = this.dialogService.open(MCFormModal, {
      header: config.title,
      style: config.style,
      styleClass: config.styleClass,
      closable: true,
      dismissableMask: true,
      position: config.position,
      templates: {
        footer: withDelete ? MCFooterWithDeleteModalForm : MCFooterModalForm
      },
      data: config
    });

    return dialog.onChildComponentLoaded;
  }

  openRight(config: MCConfigModalForm, withDelete?: boolean): Observable<MCFormModal> {
    return this.open(MCFormModalService.initConfigRight(config), withDelete);
  }

  openRightWithDelete(config: MCConfigModalForm): Observable<MCFormModal> {
    return this.openRight(config, true);
  }

  openWithDelete(config: MCConfigModalForm) {
    return this.open(config, true);
  }

  static initConfigRight(config: any): any {
    config.position = config.position ?? 'right';
    config.style = config.style ?? { margin: '0px !important', 'max-height': '100%' };
    config.styleClass = config.styleClass ?? 'w-full md:w-2xl mc-form-modal';
    return config;
  }
}
