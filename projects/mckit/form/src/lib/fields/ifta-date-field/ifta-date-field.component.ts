
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ReactiveFormsModule, ValidatorFn } from '@angular/forms';
import { MCDatePickerComponent } from '@mckit/core';
import { MCIftaField } from '../../entities/mc-ifta-field';
import { MCField } from '../../entities/mc-field';
import { MCFieldComponent } from '../mc-field.component';

@Component({
  selector: 'mc-ifta-date-field',
  imports: [ReactiveFormsModule, MCDatePickerComponent],
  templateUrl: './ifta-date-field.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './ifta-date-field.component.css'
})
export class IftaDateFieldComponent extends MCFieldComponent {

}

export class IftaDateField {

  static init(key: string | undefined, label: string, config?: {
    date_format: string,
    validators?: ValidatorFn[],
    default_value?: any,
    disabled?: boolean,
    /** Language of the names of the months and of the days, `en-US` by default. */
    locale?: string,
    /** From 0, for Sunday, to 6. */
    first_day_of_week?: number
  }): MCField {
    return MCIftaField.init({
      key: key,
      component: IftaDateFieldComponent,
      label: label,
      validators: config?.validators,
      default_value: config?.default_value,
      disabled: config?.disabled,
      extra: {
        date_format: config?.date_format ?? 'yy-mm-dd',
        locale: config?.locale,
        first_day_of_week: config?.first_day_of_week
      }
    });
  }

}
