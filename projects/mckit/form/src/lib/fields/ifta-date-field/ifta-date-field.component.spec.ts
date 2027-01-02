import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { IftaDateField, IftaDateFieldComponent } from './ifta-date-field.component';

describe('IftaDateFieldComponent', () => {
  let component: IftaDateFieldComponent;
  let fixture: ComponentFixture<IftaDateFieldComponent>;
  let control: UntypedFormControl;

  const input = () => fixture.nativeElement.querySelector('input') as HTMLInputElement;
  const find = (selector: string) => document.querySelector<HTMLElement>(`body > .mc-date-picker-panel ${selector}`);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IftaDateFieldComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(IftaDateFieldComponent);
    component = fixture.componentInstance;

    const field = IftaDateField.init('startDate', 'Start Date', {
      date_format: 'dd/mm/yy'
    });
    control = new UntypedFormControl(null);
    const group = new UntypedFormGroup({ startDate: control });

    fixture.componentRef.setInput('field', field);
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('group', group);
    fixture.detectChanges();
  });

  it('should create and set date_format', () => {
    expect(component).toBeTruthy();
    expect(component.field().config.label).toBe('Start Date');
    expect(component.field().config.date_format).toBe('dd/mm/yy');

    const defaultFormatField = IftaDateField.init('endDate', 'End Date');
    expect(defaultFormatField.config.date_format).toBe('yy-mm-dd');
  });

  it('should show the date of the form, and give a text with the same format', () => {
    control.setValue('15/03/2026');
    fixture.detectChanges();
    expect([input().id, input().value]).toEqual(['startDate', '15/03/2026']);

    input().focus();
    fixture.detectChanges();
    expect(find('.mc-date-picker-title')!.textContent).toContain('March');
    find('button[aria-label="Friday, March 20, 2026"]')!.click();
    fixture.detectChanges();
    expect([control.value, input().value]).toEqual(['20/03/2026', '20/03/2026']);
  });

  it('should follow the language and the first day of the week of the configuration', () => {
    const field = IftaDateField.init('startDate', 'Start Date', { date_format: 'd MM yy', locale: 'es', first_day_of_week: 1 });
    fixture.componentRef.setInput('field', field);
    control.setValue('15 marzo 2026');
    fixture.detectChanges();
    expect(input().value).toBe('15 marzo 2026');

    input().focus();
    fixture.detectChanges();
    expect(find('.mc-date-picker-weekday')!.textContent).toBe('lu');
    find('button[aria-label^="viernes, 20"]')!.click();
    expect(control.value).toBe('20 marzo 2026');
  });
});
