import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { CheckboxField, CheckboxFieldComponent } from './checkbox-field.component';

describe('CheckboxFieldComponent', () => {
  let component: CheckboxFieldComponent;
  let fixture: ComponentFixture<CheckboxFieldComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CheckboxFieldComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CheckboxFieldComponent);
    component = fixture.componentInstance;

    const field = CheckboxField.init('enabled', {
      label: 'Enable Notifications',
      default_value: true,
      extra: { description: 'Receive email alerts' }
    });
    const control = new UntypedFormControl(true);
    const group = new UntypedFormGroup({ enabled: control });

    fixture.componentRef.setInput('field', field);
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('group', group);
    fixture.detectChanges();
  });

  it('should create and render label and description', () => {
    expect(component).toBeTruthy();
    expect(component.field().config.label).toBe('Enable Notifications');
    expect(fixture.nativeElement.textContent).toContain('Enable Notifications');
    expect(fixture.nativeElement.textContent).toContain('Receive email alerts');
  });

  it('should have the checkbox of MC Kit, with the key of the field as its id', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input.mc-checkbox');

    expect(fixture.nativeElement.querySelector('p-checkbox')).toBeNull();
    expect([input.type, input.id, getComputedStyle(input).width]).toEqual(['checkbox', 'enabled', '18px']);
    expect(input.labels?.[0].textContent).toBe('Enable Notifications');
  });

  it('should be connected to its control', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    const control = component.control()!;
    expect(input.checked).toBeTrue();

    fixture.nativeElement.querySelector('label').click();
    expect([input.checked, control.value, control.dirty]).toEqual([false, false, true]);

    input.dispatchEvent(new Event('blur'));
    expect(control.touched).toBeTrue();

    control.setValue(true);
    expect(input.checked).toBeTrue();

    control.disable();
    expect(input.disabled).toBeTrue();
  });
});
