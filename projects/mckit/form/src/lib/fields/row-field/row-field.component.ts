import { Component, ChangeDetectionStrategy } from '@angular/core';

import { MCField } from '../../entities/mc-field';
import { ReactiveFormsModule, UntypedFormGroup } from '@angular/forms';
import { PrintFieldComponent } from '../../components/print-field/print-field.component';
import { GroupFieldComponent } from '../group-field/group-field.component';

@Component({
  selector: 'mc-row-field',
  imports: [ReactiveFormsModule, PrintFieldComponent],
  templateUrl: './row-field.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './row-field.component.css'
})
export class RowFieldComponent extends GroupFieldComponent {

  getItemClasses(index: number): string {
    if(!this.field().config.itemClasses){
      return '';
    }

    if(this.field().config.itemClasses.length < index){
      return '';
    }

    return this.field().config.itemClasses[index];
  }
}

export class RowField {

  static initWithGroup(key: string, fields: MCField[]): MCField {
    let field = MCField.init({
      key: key,
      component: RowFieldComponent,
    });
    field.config = {
      has_children: true,
      fields: fields,
      is_new_group: true
    }

    return field;
  }

  static init(fields: MCField[], extra?: any): MCField {
    let field = MCField.init({
      component: RowFieldComponent,
    });

    field.config = {
      ...extra,
      has_children: true,
      fields: fields,
      is_new_group: false
    }

    return field;
  }
}
