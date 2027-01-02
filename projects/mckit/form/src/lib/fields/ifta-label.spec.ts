import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormArray, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { MCField } from '../entities/mc-field';
import { ArrayIftaTextField } from './array-ifta-text-field/array-ifta-text-field.component';
import { IftaCurrencyField } from './ifta-currency-field/ifta-currency-field.component';
import { IftaDateField } from './ifta-date-field/ifta-date-field.component';
import { IftaMultiSelectAvatarField } from './ifta-multi-select-avatar-field/ifta-multi-select-avatar-field.component';
import { IftaMultiSelectField } from './ifta-multi-select-field/ifta-multi-select-field.component';
import { IftaMultiSelectObsField } from './ifta-multi-select-obs-field/ifta-multi-select-obs-field.component';
import { IftaPasswordField } from './ifta-password-field/ifta-password-field.component';
import { IftaSelectField } from './ifta-select-field/ifta-select-field.component';
import { IftaSelectObsField } from './ifta-select-obs-field/ifta-select-obs-field.component';
import { IftaSubSelectObsField } from './ifta-sub-select-field/ifta-sub-select-field.component';
import { IftaTextConditionalField } from './ifta-text-conditional-field/ifta-text-conditional-field.component';
import { IftaTextField } from './ifta-text-field/ifta-text-field.component';
import { IftaTextareaField } from './ifta-textarea-field/ifta-textarea-field.component';

describe('Label of the Ifta fields', () => {
  const options = [{ id: 1, name: 'One' }];
  const source = () => of(options);
  /** The ones of PrimeNG that show their value in a `<span>`, which a `<label>` cannot name. */
  const selects = ['IftaSelectField', 'IftaSelectObsField', 'IftaSubSelectField'];
  const fields: { [name: string]: MCField } = {
    ArrayIftaTextField: ArrayIftaTextField.init('field'),
    IftaTextField: IftaTextField.init('field', 'Label'),
    IftaTextConditionalField: IftaTextConditionalField.init('field', 'Label', 'parent', 1),
    IftaTextareaField: IftaTextareaField.init('field', 'Label'),
    IftaPasswordField: IftaPasswordField.init('field', 'Label'),
    IftaCurrencyField: IftaCurrencyField.init('field', 'Label'),
    IftaDateField: IftaDateField.init('field', 'Label', { date_format: 'dd-mm-yy' }),
    IftaSelectField: IftaSelectField.init('field', 'Label', options, 'name', 'id'),
    IftaSelectObsField: IftaSelectObsField.init('field', 'Label', source, 'name', 'id'),
    IftaSubSelectField: IftaSubSelectObsField.init('field', 'Label', 'parent', source, 'name', 'id'),
    IftaMultiSelectField: IftaMultiSelectField.init('field', 'Label', options, 'name', 'id'),
    IftaMultiSelectObsField: IftaMultiSelectObsField.init('field', 'Label', source, 'name', 'id'),
    IftaMultiSelectAvatarField: IftaMultiSelectAvatarField.init('field', 'Label', source, 'name', 'id'),
  };

  Object.entries(fields).forEach(([name, field]) => {
    it(`should be the one of MC Kit, connected to the field and with room for it, in ${name}`, () => {
      TestBed.configureTestingModule({ providers: [provideNoopAnimations()] });
      const isArray = name === 'ArrayIftaTextField';
      const control = new UntypedFormControl(null);
      const group = new UntypedFormGroup({ parent: new UntypedFormControl(1), field: isArray ? new FormArray([control]) : control });
      const fixture = TestBed.createComponent(field.component as Type<unknown>);
      fixture.componentRef.setInput('field', field);
      fixture.componentRef.setInput('group', group);
      if (!isArray) {
        fixture.componentRef.setInput('control', control);
      }
      fixture.detectChanges();

      const page: HTMLElement = fixture.nativeElement;
      const label = page.querySelector<HTMLLabelElement>('.mc-ifta-label > label')!;
      const text = page.querySelector('.p-select-label, .p-multiselect-label, .p-inputtext, .mc-input-text')!;
      const { paddingTop, paddingBottom } = getComputedStyle(text);

      expect(page.querySelector('p-iftalabel, .p-iftalabel')).toBeNull();
      expect(label.textContent).toBe(isArray ? 'Param 1' : 'Label');
      expect(getComputedStyle(label).position).toBe('absolute');
      expect([paddingTop, paddingBottom]).toEqual(name === 'IftaMultiSelectAvatarField' ? ['20px', '5.6px'] : ['18px', '6px']);
      expect(page.querySelector(`#${label.htmlFor}`)).not.toBeNull();
      if (!selects.includes(name)) {
        expect(label.control?.matches('input, textarea')).toBeTrue();
      }
    });
  });
});
