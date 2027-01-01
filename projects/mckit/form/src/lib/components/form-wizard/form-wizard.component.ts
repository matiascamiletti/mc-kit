
import { Component, computed, effect, input, OnInit, output, signal, viewChild, viewChildren, ChangeDetectionStrategy } from '@angular/core';
import { MCConfigFormWizard, MCFormWizardStep } from '../../entities/mc-config-form-wizard';
import { MCEventForm } from '../../entities/mc-event-form';
import { MCForm } from '../form/form.component';
import { MCStepPanelComponent } from '../step-panel/step-panel.component';
import { MCConfigForm } from '../../entities/mc-config-form';
import { StepButtonsField } from '../../fields/step-buttons-field/step-buttons-field.component';

@Component({
  selector: 'mc-form-wizard',
  imports: [MCForm, MCStepPanelComponent],
  templateUrl: './form-wizard.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './form-wizard.component.css'
})
export class MCFormWizard implements OnInit {
  config = input.required<MCConfigFormWizard>();

  /** The number of the current step. The first one is 1. */
  activeStep = signal<number>(1);

  /** The form of the first step. */
  form = viewChild<MCForm>(MCForm);
  /** The forms of all the steps, in order. */
  forms = viewChildren<MCForm>(MCForm);

  onEvent = output<MCEventForm>();

  steps = computed<MCConfigForm[]>(() => {
    let st = new Array<MCConfigForm>();

    this.config().steps.forEach((step: MCFormWizardStep, index: number) => {
      let fc = new MCConfigForm();
      fc.fields = step.fields;
      fc.fields.push(StepButtonsField.init(index, this.config().steps.length));
      fc.item = this.itemPrivate;
      st.push(fc);
    });

    return st;
  });

  itemPrivate: any;

  constructor() {
    effect(() => {
      this.form()?.patchValues(this.itemPrivate);
    });
  }

  ngOnInit(): void {
    this.itemPrivate = this.config().item;
  }

  onClickNext(currentIndex: number): void {
    this.saveValues();
    this.activeStep.set(currentIndex + 2);
  }

  onClickBack(currentIndex: number): void {
    this.saveValues();
    this.activeStep.set(currentIndex);
  }

  /** Puts the values of every step in the item. If two steps have the same field, the one of the first step is used. */
  private saveValues(): void {
    this.itemPrivate = Object.assign({}, this.itemPrivate, ...this.forms().map(form => form.getValues()).reverse());
  }

  onEventForm(event: MCEventForm) {
    switch (event.key) {
      case 'step-back':
        this.onClickBack(event.content);
        break;
      case 'step-next':
        this.onClickNext(event.content);
        break;
      case 'submit':
          this.saveValues();
          this.onEvent.emit(MCEventForm.init('submit', this.itemPrivate));
          break;
      default:
        this.onEvent.emit(event);
        break;
    }
  }
}
