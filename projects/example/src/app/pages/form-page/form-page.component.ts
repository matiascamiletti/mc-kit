
import { Component, OnInit, signal, viewChild, ChangeDetectionStrategy } from '@angular/core';
import { ArrayField, ArrayIftaTextField, ConditionalField, DividerField, IftaDateField, IftaSelectField, IftaSelectObsField, MCConfigForm, MCEventForm, MCField, MCForm, RowField, IftaPasswordField, ColorField, CheckboxField, ConditionalFuncField, HtmlField, IftaCurrencyField } from '../../../../../mckit/form/src/public-api';
import { IftaTextField } from '../../../../../mckit/form/src/lib/fields/ifta-text-field/ifta-text-field.component';
import { SubmitButtonField } from '../../../../../mckit/form/src/lib/fields/submit-button-field/submit-button-field.component';
import { Validators } from '@angular/forms';
import { OpenModalFieldComponent } from '../../fields/open-modal-field/open-modal-field.component';
import { IftaTextConditionalField } from '../../../../../mckit/form/src/lib/fields/ifta-text-conditional-field/ifta-text-conditional-field.component';
import { of } from 'rxjs';
import { MonacoField } from '../../../../../mckit/monaco-field/src/public-api';
import { IftaMultiSelectField } from '../../../../../mckit/form/src/lib/fields/ifta-multi-select-field/ifta-multi-select-field.component';
import { IftaMultiSelectObsField } from '../../../../../mckit/form/src/lib/fields/ifta-multi-select-obs-field/ifta-multi-select-obs-field.component';
import { IftaMultiSelectAvatarField } from '../../../../../mckit/form/src/lib/fields/ifta-multi-select-avatar-field/ifta-multi-select-avatar-field.component';

@Component({
  selector: 'app-form-page',
  imports: [MCForm],
  templateUrl: './form-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './form-page.component.scss'
})
export class FormPageComponent implements OnInit {

  formComponent = viewChild(MCForm);

  formConfig = signal<MCConfigForm>(new MCConfigForm());

  ngOnInit(): void {
    this.loadForm();
  }

  onSubmit(result: any) {
    setTimeout(() => {
      this.formComponent()?.emitEvent(MCEventForm.init('stop-loading'));
    }, 2000);
  }

  onEventForm(event: MCEventForm) {
    console.log(event);

    switch (event.key) {
      case 'submit':
        this.onSubmit(event.content);
        break;
    }
  }

  loadForm() {
    let config = this.formConfig();
    config.item = {
      lastname: 'Doe',
      address: {
        country: 'mexico'
      },
      team_members: ['u-1', 'u-2', 'u-5', 'u-6', 'u-7']
    };
    config.fields = [
      IftaTextField.init('firstname', 'Firstname', { validators: [Validators.required] }),
      IftaTextField.init('lastname', 'Lastname'),
      IftaPasswordField.init('password', 'Password', { extra: { feedback: true } }),
      IftaCurrencyField.init('amount', 'Amount', { prepended: '$', appended: 'USD' }),
      MCField.initCustom('open-modal', OpenModalFieldComponent, {}),
      RowField.init([
        IftaTextField.init('email', 'Email'),
        IftaTextField.init('phone', 'Phone'),
      ]),
      RowField.initWithGroup('address', [
        IftaTextField.init('address', 'Address'),
        IftaTextField.init('state', 'State'),
        IftaSelectField.init('country', 'Country', [
          { label: 'USA', value: 'usa' },
          { label: 'Canada', value: 'canada-country' },
          { label: 'Mexico', value: 'mexico' }
        ], 'label', 'value'),
        IftaTextConditionalField.init('department', 'Department', 'country', 'canada-country'),
        ConditionalField.init('country', ['mexico', 'usa'], [
          IftaTextField.init('department2', 'Deparment2'),
        ])
      ]),
      DividerField.init('Client info'),
      IftaSelectObsField.init('client', 'Client', () => of([
        { id: 'client-1', title: 'Client 1' },
        { id: 'client-2', title: 'Client 2' },
        { id: 'client-3', title: 'Client 3' },
        { id: 'client-4', title: 'Client 4' },
        { id: 'client-5', title: 'Client 5' }
      ]), 'title', 'id', { extra_params: { 'client_title': 'title' } }),
      IftaSelectObsField.init('client_two', 'Client With OnChange', () => of([
        { id: 'client-1', title: 'Client 1' },
        { id: 'client-2', title: 'Client 2' },
        { id: 'client-3', title: 'Client 3' },
        { id: 'client-4', title: 'Client 4' },
        { id: 'client-5', title: 'Client 5' }
      ]), 'title', 'id', {
        on_change: (selectedItem) => {
          return {
            firstname: selectedItem.title
          }
        }
      }),
      DividerField.init('Products'),
      ArrayField.init(
        'items',
        [
          IftaTextField.init('item', 'Item'),
          IftaTextField.init('quantity', 'Quantity'),
          IftaTextField.init('price', 'Price'),
        ],
        { labelAddButton: 'Add Item', labelTitlePanel: 'Producto', allow_order: true }
      ),
      DividerField.init('Monaco Editor'),
      MonacoField.initOneLine({
        key: 'one_line',
        language: 'json',
        label: 'Variable',
        suggestions: {
          trigger: '{',
          labelConfig: '{{__VAR__}}',
          insertText: '{__VAR__}',
          suggestions: [
            { title: 'var1', detail: 'Variable 1' },
            { title: 'var2', detail: 'Variable 2' },
            { title: 'var3', detail: 'Variable 3' },
          ]
        }
      }),
      MonacoField.init({ key: 'json_data', language: 'json' }),
      DividerField.init('Events'),
      ArrayIftaTextField.init('events', { labelAddButton: 'Add Event', labelTitlePanel: 'Events' }),
      IftaDateField.init('date', 'Date', { date_format: 'dd-mm-yy' }),
      ColorField.init('color', { label: 'Color Hex' }),
      CheckboxField.init('checkbox', { label: 'Checkbox', extra: { description: 'Checkbox description' } }),
      ConditionalFuncField.init((values: any) => {
        return values.checkbox;
      }, [
        IftaTextField.init('conditional_field', 'Conditional Field')
      ]),
      DividerField.init('Multi Select'),
      IftaMultiSelectField.init('multi_select', 'Multi Select', [
        { label: 'Option 1', value: 'option-1' },
        { label: 'Option 2', value: 'option-2' },
        { label: 'Option 3', value: 'option-3' },
      ], 'label', 'value', { classes: 'mb-3' }),
      IftaMultiSelectObsField.init('client_obs', 'Client', () => of([
        { id: 'client-1', title: 'Client 1' },
        { id: 'client-2', title: 'Client 2' },
        { id: 'client-3', title: 'Client 3' },
        { id: 'client-4', title: 'Client 4' },
        { id: 'client-5', title: 'Client 5' }
      ]), 'title', 'id'),
      DividerField.init('Avatar Multi Select (Users)'),
      IftaMultiSelectAvatarField.init('team_members', 'Team Members', () => of([
        { id: 'u-1', name: 'Amy Elsner', email: 'amy@company.com', photo: 'https://primefaces.org/cdn/primeng/images/demo/avatar/amyelsner.png' },
        { id: 'u-2', name: 'Anna Fali', email: 'anna@company.com', photo: 'https://primefaces.org/cdn/primeng/images/demo/avatar/annafali.png' },
        { id: 'u-3', name: 'Asiya Javayant', email: 'asiya@company.com', photo: 'https://primefaces.org/cdn/primeng/images/demo/avatar/asiyajavayant.png' },
        { id: 'u-4', name: 'Bernardo Dominic', email: 'bernardo@company.com', photo: 'https://primefaces.org/cdn/primeng/images/demo/avatar/bernardodominic.png' },
        { id: 'u-5', name: 'Elwin Sharvill', email: 'elwin@company.com', photo: 'https://primefaces.org/cdn/primeng/images/demo/avatar/elwinsharvill.png' },
        { id: 'u-6', name: 'Ioni Bowcher', email: 'ioni@company.com', photo: 'https://primefaces.org/cdn/primeng/images/demo/avatar/ionibowcher.png' },
        { id: 'u-7', name: 'Xuxue Feng', email: 'xuxue@company.com', photo: 'https://primefaces.org/cdn/primeng/images/demo/avatar/xuxuefeng.png' },
      ]), 'name', 'id', 'photo', { maxSelectedAvatars: 5 }),
      HtmlField.init('Esto es un campo de <strong>HTML directo</strong>'),
      IftaSelectObsField.init('client_three_with_filter', 'Client', () => of([
        { id: 'client-1', title: 'Client 1' },
        { id: 'client-2', title: 'Client 2' },
        { id: 'client-3', title: 'Client 3' },
        { id: 'client-4', title: 'Client 4' },
        { id: 'client-5', title: 'Client 5' }
      ]), 'title', 'id', {
        with_filter: true,
        on_filter: (query: string) => {
          if (query == 'matias') {
            return of([
              { id: 'client-matias', title: 'Client Matias' }
            ]);
          }

          return of([]);
        }
      }),
      SubmitButtonField.init('submit', 'Submit', { icon: 'pi pi-check' })
    ];

    this.formConfig.set(config);
  }
}
