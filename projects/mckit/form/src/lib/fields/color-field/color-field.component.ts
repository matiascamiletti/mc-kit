
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ReactiveFormsModule, ValidatorFn } from '@angular/forms';
import { MCColorPickerComponent } from '@mckit/core';
import { MCField } from '../../entities/mc-field';
import { MCFieldComponent } from '../mc-field.component';
import { MCIftaField } from '../../entities/mc-ifta-field';

@Component({
  selector: 'mc-color-field',
  imports: [ReactiveFormsModule, MCColorPickerComponent],
  templateUrl: './color-field.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './color-field.component.css'
})
export class ColorFieldComponent extends MCFieldComponent {

}

export class ColorField {

  static init(key: string | undefined, config?: {
    label?: string,
    validators?: ValidatorFn[],
    default_value?: any,
    disabled?: boolean,
    extra?: any
  }): MCField {
    return MCIftaField.init({
      key: key,
      component: ColorFieldComponent,
      label: config?.label ?? '',
      validators: config?.validators,
      default_value: config?.default_value,
      disabled: config?.disabled,
      extra: config?.extra
    });
  }

}
