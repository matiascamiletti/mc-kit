import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { IftaTextareaField, IftaTextareaFieldComponent } from './ifta-textarea-field.component';

describe('IftaTextareaFieldComponent', () => {
  let component: IftaTextareaFieldComponent;
  let fixture: ComponentFixture<IftaTextareaFieldComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IftaTextareaFieldComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(IftaTextareaFieldComponent);
    component = fixture.componentInstance;

    const field = IftaTextareaField.init('description', 'Description', {
      default_value: 'Initial bio'
    });
    const control = new UntypedFormControl('Initial bio');
    const group = new UntypedFormGroup({ description: control });

    fixture.componentRef.setInput('field', field);
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('group', group);
    fixture.detectChanges();
  });

  it('should create and render textarea label', () => {
    expect(component).toBeTruthy();
    expect(component.field().config.label).toBe('Description');
    expect(fixture.nativeElement.textContent).toContain('Description');
  });

  it('should have the text area of MC Kit, with room for its label and a fixed size', () => {
    const textarea: HTMLTextAreaElement = fixture.nativeElement.querySelector('textarea.mc-textarea');
    const { borderTopWidth, paddingTop, paddingBottom, resize } = getComputedStyle(textarea);

    expect(fixture.nativeElement.querySelector('.p-textarea')).toBeNull();
    expect([borderTopWidth, paddingTop, paddingBottom, resize]).toEqual(['1px', '18px', '6px', 'none']);
    expect(textarea.labels?.[0].textContent).toBe('Description');
  });

  it('should be connected to its control', () => {
    const textarea: HTMLTextAreaElement = fixture.nativeElement.querySelector('textarea');
    expect(textarea.value).toBe('Initial bio');

    textarea.value = 'Two\nlines';
    textarea.dispatchEvent(new Event('input'));
    expect(component.control()!.value).toBe('Two\nlines');

    component.control()!.disable();
    expect(textarea.disabled).toBeTrue();
  });
});
