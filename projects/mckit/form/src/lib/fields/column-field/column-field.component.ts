import { Component, ChangeDetectionStrategy } from '@angular/core';
import { MCFieldComponent } from '../mc-field.component';

import { MCField } from '../../entities/mc-field';
import { ReactiveFormsModule } from '@angular/forms';
import { PrintFieldComponent } from '../../components/print-field/print-field.component';

@Component({
  selector: 'mc-column-field',
  imports: [ReactiveFormsModule, PrintFieldComponent],
  templateUrl: './column-field.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './column-field.component.css'
})
export class ColumnFieldComponent extends MCFieldComponent {

}

export interface ColumnFieldConfig {
  classes?: string;
  containerFieldClass?: string;
}

export class ColumnField {

  static init(fields: MCField[], extra?: ColumnFieldConfig): MCField {
    let field = MCField.init({
      component: ColumnFieldComponent,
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
