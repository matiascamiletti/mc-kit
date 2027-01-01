import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormArray, FormControl, UntypedFormGroup } from '@angular/forms';
import { ArrayIftaTextField, ArrayIftaTextFieldComponent } from './array-ifta-text-field.component';

describe('ArrayIftaTextFieldComponent', () => {
  let component: ArrayIftaTextFieldComponent;
  let fixture: ComponentFixture<ArrayIftaTextFieldComponent>;
  let group: UntypedFormGroup;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArrayIftaTextFieldComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ArrayIftaTextFieldComponent);
    component = fixture.componentInstance;

    const field = ArrayIftaTextField.init('params', {
      labelAddButton: 'Add Param',
      labelTitlePanel: 'Parameters'
    });

    group = new UntypedFormGroup({
      params: new FormArray<FormControl<string | null>>([])
    });

    fixture.componentRef.setInput('field', field);
    fixture.componentRef.setInput('group', group);
    fixture.detectChanges();
  });

  it('should create and initialize ArrayIftaTextField', () => {
    expect(component).toBeTruthy();
    expect(component.field().config.is_array_string).toBeTrue();
    expect(component.field().config.labelAddButton).toBe('Add Param');
  });

  it('should add and remove string controls', () => {
    component.onClickAdd();
    component.onClickAdd();
    expect(component.formArray().length).toBe(2);

    component.formArray().at(0).setValue('val1');
    component.onClickRemove(0);
    expect(component.formArray().length).toBe(1);
  });

  describe('buttons', () => {
    const buttons = (): HTMLButtonElement[] => Array.from(fixture.nativeElement.querySelectorAll('button'));
    const name = (button: HTMLButtonElement): string => button.getAttribute('aria-label') ?? button.textContent?.trim() ?? '';
    const named = (wanted: string): HTMLButtonElement[] => buttons().filter((button) => name(button) === wanted);
    const values = (): (string | null)[] => component.formArray().controls.map((control) => control.value);

    beforeEach(() => {
      ['one', 'two', 'three'].forEach((value, index) => {
        component.onClickAdd();
        component.formArray().at(index).setValue(value);
      });
      fixture.detectChanges();
    });

    it('should be plain HTML, each one with its name, and not send the form that contains them', () => {
      expect(fixture.nativeElement.querySelector('p-button')).toBeNull();
      expect(buttons().map(name)).toEqual(['Remove', 'Remove', 'Remove', 'Add Param']);
      expect(buttons().every((button) => button.type === 'button')).toBeTrue();
    });

    it('should remove its row', () => {
      named('Remove')[1].click();
      fixture.detectChanges();

      expect(values()).toEqual(['one', 'three']);
      expect(named('Remove').length).toBe(2);
    });

    it('should add an empty row at the end', () => {
      named('Add Param')[0].click();
      fixture.detectChanges();

      expect(values()).toEqual(['one', 'two', 'three', '']);
    });

    it('should have its icon before its text in the one that adds, and a default text', () => {
      const [icon, text] = Array.from(named('Add Param')[0].children);
      expect([icon.className, icon.getAttribute('aria-hidden')]).toEqual(['mc-button-icon pi pi-plus-circle', 'true']);
      expect([text.className, text.textContent, named('Add Param')[0].getAttribute('aria-label')]).toEqual(['mc-button-label', 'Add Param', null]);

      fixture.componentRef.setInput('field', ArrayIftaTextField.init('params'));
      fixture.detectChanges();
      expect(named('Add row').length).toBe(1);
    });

    it('should be as wide as the buttons with only an icon, and keep a name, when the one that adds has no text', () => {
      fixture.componentRef.setInput('field', ArrayIftaTextField.init('params', { labelAddButton: '' }));
      fixture.detectChanges();
      const add = buttons().at(-1)!;

      expect([add.childElementCount, getComputedStyle(add).width, getComputedStyle(add).height]).toEqual([1, '36px', '35px']);
      expect(add.getAttribute('aria-label')).toBe('Add row');
    });

    it('should have the icon of what each one does, hidden from screen readers', () => {
      const icons = buttons().map((button) => button.querySelector('.pi')!);

      expect(icons.map((icon) => icon.className)).toEqual([...Array(3).fill('mc-button-icon pi pi-trash'), 'mc-button-icon pi pi-plus-circle']);
      expect(icons.every((icon) => icon.getAttribute('aria-hidden') === 'true')).toBeTrue();
    });

    it('should keep the icon of the one that adds at the left of the text when the page goes from right to left', () => {
      fixture.nativeElement.dir = 'rtl';

      expect(getComputedStyle(named('Add Param')[0].querySelector('.pi')!).order).toBe('1');
    });

    it('should keep the one that removes away from its field, with the Tailwind of the application', () => {
      expect(named('Remove')[0].classList.contains('ml-3')).toBeTrue();
    });

    it('should keep the width of the one that removes when the row is too narrow, also without the Tailwind of the application', () => {
      const row = named('Remove')[0].parentElement!;
      row.style.cssText = 'display: flex; width: 20px';

      expect(named('Remove')[0].classList.contains('shrink-0')).toBeTrue();
      expect(getComputedStyle(named('Remove')[0]).width).toBe('36px');
    });

    it('should have their look without the theme and the Tailwind of the application', () => {
      const look = (button: HTMLButtonElement): string[] => {
        const { backgroundColor, borderRadius, color, height } = getComputedStyle(button);
        return [backgroundColor, color, height, borderRadius];
      };

      expect(look(named('Remove')[0])).toEqual(['rgba(0, 0, 0, 0)', 'rgb(239, 68, 68)', '36px', '50%']);
      expect(getComputedStyle(named('Remove')[0]).width).toBe('36px');
      expect(look(named('Add Param')[0])).toEqual(['rgba(0, 0, 0, 0)', 'rgb(16, 185, 129)', '35px', '6px']);
    });

    it('should follow the theme of the application', () => {
      fixture.nativeElement.style.cssText = '--p-button-transition-duration: 0s; --p-button-text-danger-color: rgb(1, 1, 1); --p-button-link-color: rgb(2, 2, 2);';

      expect([named('Remove')[0], named('Add Param')[0]].map((button) => getComputedStyle(button).color)).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)']);
    });
  });

  it('should have the text field of MC Kit, with room for its label', () => {
    component.onClickAdd();
    fixture.detectChanges();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input.mc-input-text');
    const { borderTopWidth, paddingTop, paddingBottom } = getComputedStyle(input);

    expect(fixture.nativeElement.querySelector('.p-inputtext')).toBeNull();
    expect([borderTopWidth, paddingTop, paddingBottom]).toEqual(['1px', '18px', '6px']);
  });
});
