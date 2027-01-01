
import { Component, ChangeDetectionStrategy, computed } from '@angular/core';
import { ReactiveFormsModule, ValidatorFn } from '@angular/forms';
import { IftaLabelModule } from 'primeng/iftalabel';
import { InputNumberModule } from 'primeng/inputnumber';
import { MCFieldComponent } from '../mc-field.component';
import { MCField } from '../../entities/mc-field';
import { MCIftaField } from '../../entities/mc-ifta-field';

@Component({
  selector: 'mc-ifta-currency-field',
  imports: [ReactiveFormsModule, IftaLabelModule, InputNumberModule],
  templateUrl: './ifta-currency-field.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './ifta-currency-field.component.css'
})
export class IftaCurrencyFieldComponent extends MCFieldComponent {

  /** The fields made with `init` have the `extra` options directly in the configuration. */
  protected readonly extra = computed(() => ({ ...this.field().config, ...this.field().config.extra }));
}

export class IftaCurrencyField {

  static init(key: string|undefined, label: string, config?: {
      validators?: ValidatorFn[],
      default_value?: any,
      disabled?: boolean,
      prepended?: string,
      appended?: string,
      extra?: any
  }): MCField {
    let extraObj = config?.extra != undefined ? config.extra : {};
    extraObj.prepended = config?.prepended;
    extraObj.appended = config?.appended;

    return MCIftaField.init({
      key: key,
      component: IftaCurrencyFieldComponent,
      label: label,
      validators: config?.validators,
      default_value: config?.default_value,
      disabled: config?.disabled,
      extra: extraObj
    });
  }

}
