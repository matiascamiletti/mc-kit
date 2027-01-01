
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { MCField } from '../../entities/mc-field';
import { MCFieldComponent } from '../mc-field.component';

@Component({
  selector: 'mc-divider-field',
  templateUrl: './divider-field.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './divider-field.component.css'
})
export class DividerFieldComponent extends MCFieldComponent {

}

export class DividerField {

  static init(label: string|undefined): MCField {
    let field = MCField.init({
      component: DividerFieldComponent,
      no_control: true,
    });
    field.config.label = label;
    return field;
  }

}
