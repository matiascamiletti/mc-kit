import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCFormWizard } from './form-wizard.component';
import { MCConfigFormWizard } from '../../entities/mc-config-form-wizard';
import { Validators } from '@angular/forms';
import { HiddenField } from '../../fields/hidden-field/hidden-field.component';
import { IftaTextField } from '../../fields/ifta-text-field/ifta-text-field.component';
import { MCEventForm } from '../../entities/mc-event-form';

describe('MCFormWizard', () => {
  let component: MCFormWizard;
  let fixture: ComponentFixture<MCFormWizard>;
  let wizardConfig: MCConfigFormWizard;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MCFormWizard]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MCFormWizard);
    component = fixture.componentInstance;

    wizardConfig = {
      steps: [
        { title: 'Step 1', fields: [HiddenField.init('firstName')] },
        { title: 'Step 2', fields: [HiddenField.init('lastName')] }
      ],
      item: { firstName: 'John', lastName: 'Doe' }
    };
    fixture.componentRef.setInput('config', wizardConfig);
    fixture.detectChanges();
  });

  it('should create and compute steps with StepButtonsField appended', () => {
    expect(component).toBeTruthy();
    expect(component.steps().length).toBe(2);
    expect(component.steps()[0].fields.some(f => f.key === 'step-buttons')).toBeTrue();
  });

  it('should handle step-next, step-back, submit, and custom events', () => {
    const emitted: MCEventForm[] = [];
    component.onEvent.subscribe(ev => emitted.push(ev));

    component.onEventForm(MCEventForm.init('step-next', 0));
    expect(component.activeStep()).toBe(2);

    component.onEventForm(MCEventForm.init('step-back', 1));
    expect(component.activeStep()).toBe(1);

    component.onEventForm(MCEventForm.init('submit', {}));
    expect(emitted.length).toBe(1);
    expect(emitted[0].key).toBe('submit');
    expect(emitted[0].content).toEqual(jasmine.objectContaining({ firstName: 'John', lastName: 'Doe' }));

    component.onEventForm(MCEventForm.init('custom-event', 'data'));
    expect(emitted.length).toBe(2);
    expect(emitted[1].key).toBe('custom-event');
  });

  describe('steps', () => {
    const host = (): HTMLElement => fixture.nativeElement;
    const all = (selector: string): HTMLElement[] => Array.from(host().querySelectorAll<HTMLElement>(selector));
    const titles = (): HTMLElement[] => all('.mc-step-header');
    const field = (): HTMLInputElement => host().querySelector('input')!;
    const write = (value: string): void => {
      field().value = value;
      field().dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const click = (name: string): void => {
      all('mc-step-buttons-field button').find(button => button.textContent?.trim() === name)!.click();
      fixture.detectChanges();
    };
    const goTo = (step: number): void => {
      titles()[step - 1].click();
      fixture.detectChanges();
    };
    const open = (config: MCConfigFormWizard): void => {
      fixture = TestBed.createComponent(MCFormWizard);
      component = fixture.componentInstance;
      fixture.componentRef.setInput('config', config);
      fixture.detectChanges();
    };

    beforeEach(() => open({
      steps: [
        { title: 'Basic', fields: [IftaTextField.init('firstname', 'Firstname')] },
        { title: 'Advanced', fields: [IftaTextField.init('lastname', 'Lastname', { validators: [Validators.required] })] },
        { title: 'Confirm', fields: [IftaTextField.init('email', 'Email')] },
      ],
      item: { id: 7, lastname: 'Doe' },
    }));

    it('should show the number and the title of each step, with a line between them', () => {
      expect(titles().map(title => title.textContent?.trim())).toEqual(['1Basic', '2Advanced', '3Confirm']);
      expect(all('.mc-step').map(step => step.querySelectorAll('.mc-step-separator').length)).toEqual([1, 1, 0]);
      expect(host().querySelector('p-stepper')).toBeNull();
    });

    it('should tell screen readers which step is the current one, and name its content', () => {
      const current = (): (string | null)[] => titles().map(title => title.getAttribute('aria-current'));
      const shown = (): (string | null)[] => all('[role=group]').filter(panel => !panel.hidden).map(panel => panel.getAttribute('aria-label'));
      expect(current()).toEqual(['step', null, null]);
      expect(shown()).toEqual(['Basic']);

      click('Next');
      expect(current()).toEqual([null, 'step', null]);
      expect(shown()).toEqual(['Advanced']);
    });

    it('should go to any step from its title, which the keyboard can use, also when the current one is not valid', () => {
      expect(titles().map(title => [title.localName, title.getAttribute('type'), title.tabIndex])).toEqual(Array(3).fill(['button', 'button', 0]));

      goTo(2);
      write('');
      goTo(3);
      expect(component.activeStep()).toBe(3);
      expect(field().id).toBe('email');
    });

    it('should have only the form of the current step in the page, and keep what was written in the others', () => {
      const forms = component.forms();
      expect(forms.length).toBe(3);

      write('Ana');
      click('Next');
      expect(all('input').map(input => input.id)).toEqual(['lastname']);
      expect(field().value).toBe('Doe');

      write('Lopez');
      goTo(3);
      click('Back');
      expect(field().value).toBe('Lopez');
      click('Back');
      expect(field().value).toBe('Ana');
      expect(component.forms()).toEqual(forms);
    });

    it('should send what was written in every step, with the rest of the item', () => {
      const sent: unknown[] = [];
      component.onEvent.subscribe(event => sent.push([event.key, event.content]));

      write('Ana');
      click('Next');
      write('Lopez');
      goTo(3);
      write('a@b.c');
      click('Confirm');

      expect(sent).toEqual([['submit', { id: 7, firstname: 'Ana', lastname: 'Lopez', email: 'a@b.c' }]]);
    });

    it('should send the value of the first step when two steps have the same field', () => {
      let sent: unknown;
      open({
        steps: [
          { title: 'One', fields: [IftaTextField.init('name', 'Name')] },
          { title: 'Two', fields: [IftaTextField.init('name', 'Name')] },
        ],
        item: { name: 'Old' },
      });
      component.onEvent.subscribe(event => sent = event.content);

      write('New');
      click('Next');
      click('Confirm');

      expect(sent).toEqual({ name: 'New' });
    });

    it('should have their look without the theme and the Tailwind of the application', () => {
      host().style.cssText = '--p-stepper-transition-duration: 0s';
      goTo(2);
      const colors = (selector: string, property: 'color' | 'backgroundColor'): string[] => all(selector).map(element => getComputedStyle(element)[property]);
      const [active, muted, line] = ['rgb(16, 185, 129)', 'rgb(100, 116, 139)', 'rgb(226, 232, 240)'];

      expect(colors('.mc-step-number', 'color')).toEqual([muted, active, muted]);
      expect(colors('.mc-step-title', 'color')).toEqual([muted, active, muted]);
      expect(colors('.mc-step-separator', 'backgroundColor')).toEqual([active, line]);
      expect(all('.mc-step-number').map(({ offsetWidth, offsetHeight }) => [offsetWidth, offsetHeight])).toEqual(Array(3).fill([32, 32]));
    });

    it('should follow the theme of the application', () => {
      host().style.cssText = '--p-stepper-transition-duration: 0s; --p-primary-color: rgb(1, 1, 1); --p-stepper-step-number-size: 50px';

      expect(getComputedStyle(all('.mc-step-title')[0]).color).toBe('rgb(1, 1, 1)');
      expect(all('.mc-step-number')[0].offsetHeight).toBe(50);
    });
  });
});
