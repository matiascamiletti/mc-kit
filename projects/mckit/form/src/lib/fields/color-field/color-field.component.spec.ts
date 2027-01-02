import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { ColorField, ColorFieldComponent } from './color-field.component';

describe('ColorFieldComponent', () => {
  let component: ColorFieldComponent;
  let fixture: ComponentFixture<ColorFieldComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ColorFieldComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ColorFieldComponent);
    component = fixture.componentInstance;

    const field = ColorField.init('themeColor', {
      label: 'Theme Color',
      default_value: '#336699'
    });
    const control = new UntypedFormControl('#336699');
    const group = new UntypedFormGroup({ themeColor: control });

    fixture.componentRef.setInput('field', field);
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('group', group);
    fixture.detectChanges();
  });

  it('should create and display color value', () => {
    expect(component).toBeTruthy();
    expect(component.field().config.label).toBe('Theme Color');
    expect(fixture.nativeElement.textContent).toContain('#336699');
  });

  it('should have the color of the control, in a button with the label of the field', () => {
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('#themeColor');
    expect(getComputedStyle(button).backgroundColor).toBe('rgb(51, 102, 153)');
    expect(button.labels![0].textContent).toBe('Theme Color');
  });

  it('should give the form the chosen color as #rrggbb, and show it', () => {
    fixture.nativeElement.querySelector('#themeColor').click();
    fixture.detectChanges();
    const handle = document.querySelector<HTMLElement>('.mc-color-picker-shade-handle')!;
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    fixture.detectChanges();
    expect(component.control()!.value).toBe('#999999');
    expect(fixture.nativeElement.textContent).toContain('#999999');
  });

  it('should show when it is empty', () => {
    component.control()!.setValue(null);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Empty');
  });
});
