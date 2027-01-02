import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { IftaSelectObsField, IftaSelectObsFieldComponent } from './ifta-select-obs-field.component';

describe('IftaSelectObsFieldComponent', () => {
  let component: IftaSelectObsFieldComponent;
  let fixture: ComponentFixture<IftaSelectObsFieldComponent>;
  let control: UntypedFormControl;
  let group: UntypedFormGroup;

  const mockOptions = [
    { id: 1, name: 'Option One', code: 'O1' },
    { id: 2, name: 'Option Two', code: 'O2' }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IftaSelectObsFieldComponent],
      providers: [provideNoopAnimations()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(IftaSelectObsFieldComponent);
    component = fixture.componentInstance;

    const field = IftaSelectObsField.init(
      'itemId',
      'Select Item',
      () => of(mockOptions),
      'name',
      'id',
      {
        on_change: (selected: any) => (selected ? { mirroredName: selected.name } : undefined),
        extra_params: { extraCode: 'code' },
        with_filter: true,
        on_filter: (query: string) => of(mockOptions.filter(o => o.name.includes(query)))
      }
    );

    control = new UntypedFormControl(null);
    group = new UntypedFormGroup({
      itemId: control,
      mirroredName: new UntypedFormControl('')
    });

    fixture.componentRef.setInput('field', field);
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('group', group);
    fixture.detectChanges();
  });

  it('should create, load options, and add extra_params controls', () => {
    expect(component).toBeTruthy();
    expect(component.options().length).toBe(2);
    expect(group.get('extraCode')).toBeTruthy();
  });

  it('should patch group via on_change when control value changes', () => {
    control.setValue(2);
    expect(group.get('mirroredName')?.value).toBe('Option Two');
  });

  it('should set extra_params controls on onChange', () => {
    component.onChange({ value: 1 });
    expect(group.get('extraCode')?.value).toBe('O1');
  });

  it('should filter options via on_filter and reload all options when filter is empty', () => {
    component.onFilter({ filter: 'Two' });
    expect(component.options().length).toBe(1);
    expect(component.options()[0].id).toBe(2);

    component.onFilter({ filter: '' });
    expect(component.options().length).toBe(2);
  });

  it('should choose and search from the list of the field', () => {
    fixture.autoDetectChanges();
    const list = () => document.querySelector<HTMLElement>('body > .mc-select-panel');
    const choices = () => Array.from(list()!.querySelectorAll<HTMLElement>('.mc-select-option'));
    const button = fixture.nativeElement.querySelector('#itemId') as HTMLButtonElement;
    button.click();
    const search = list()!.querySelector('input')!;
    search.value = 'Two';
    search.dispatchEvent(new Event('input'));
    expect(choices().map((choice) => choice.textContent)).toEqual(['Option Two']);

    choices()[0].click();
    expect(group.value).toEqual({ itemId: 2, mirroredName: 'Option Two', extraCode: 'O2' });
    expect([list(), button.textContent]).toEqual([null, 'Option Two']);
  });

  it('should wait for the options, without opening the list', () => {
    component.isLoading.set(true);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('#itemId') as HTMLButtonElement;
    button.click();
    fixture.detectChanges();
    expect([button.getAttribute('aria-busy'), button.getAttribute('aria-expanded')]).toEqual(['true', 'false']);
  });
});
