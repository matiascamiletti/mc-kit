import { Component, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { MCFieldComponent } from '../mc-field.component';
import { MCField } from '../../entities/mc-field';

import { FormArray, ReactiveFormsModule, UntypedFormGroup } from '@angular/forms';
import { MCFormService } from '../../services/mc-form.service';
import { PrintFieldComponent } from '../../components/print-field/print-field.component';
import { ButtonModule } from 'primeng/button';
import { PanelModule } from 'primeng/panel';

@Component({
  selector: 'mc-array-field',
  imports: [ReactiveFormsModule, PrintFieldComponent, PanelModule, ButtonModule],
  templateUrl: './array-field.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './array-field.component.css'
})
export class ArrayFieldComponent extends MCFieldComponent {

  formService = inject(MCFormService);

  formArray = computed(() => {
    let formArray: FormArray<UntypedFormGroup> = (this.group().get(this.field().key!)) as FormArray<UntypedFormGroup>;
    return formArray;
  });

  onClickAdd() {
    // Verify if the element is FormArray
    if (!(this.group().get(this.field().key!) instanceof FormArray)) {
      // Create the form Array and set it in the group
      this.group().setControl(this.field().key!, new FormArray([]));
    }

    let formArray: FormArray<UntypedFormGroup> = (this.group().get(this.field().key!)) as FormArray<UntypedFormGroup>;

    let newGroup = new UntypedFormGroup({});
    this.formService.loadFields(newGroup, this.field().config.fields, {});

    formArray.push(newGroup);
  }

  onClickRemove(index: number) {
    let formArray: FormArray<UntypedFormGroup> = (this.group().get(this.field().key!)) as FormArray<UntypedFormGroup>;
    formArray.removeAt(index);
  }

  moveItem(index: number, direction: number) {
    const formArray = this.formArray();
    const newIndex = index + direction;

    if (newIndex >= 0 && newIndex < formArray.length) {
      const currentControl = formArray.at(index);
      formArray.removeAt(index);
      formArray.insert(newIndex, currentControl);
    }
  }
}


export class ArrayField {

  static init(key: string, fields: MCField[], data?: {
    labelAddButton?: string,
    labelTitlePanel?: string,
    allow_order?: boolean,
    allow_add?: boolean,
    classes?: string
  }): MCField {
    let field = MCField.init({
      key: key,
      component: ArrayFieldComponent,
    });
    field.config = {
      is_array: true,
      fields: fields,
      labelAddButton: data?.labelAddButton,
      labelTitlePanel: data?.labelTitlePanel,
      allow_order: data?.allow_order,
      allow_add: data?.allow_add ?? true,
      classes: data?.classes,
    }

    return field;
  }

}
