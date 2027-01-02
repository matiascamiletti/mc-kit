import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { MCField } from '../../entities/mc-field';
import { IftaCurrencyField, IftaCurrencyFieldComponent } from './ifta-currency-field.component';

describe('IftaCurrencyFieldComponent', () => {
  let component: IftaCurrencyFieldComponent;
  let fixture: ComponentFixture<IftaCurrencyFieldComponent>;

  const addons = (): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll('.mc-input-group-addon'));
  const texts = (): string[] => addons().map((addon) => addon.textContent!);
  const input = (): HTMLInputElement => fixture.nativeElement.querySelector('input');
  /** Top left, top right, bottom right and bottom left. */
  const corners = (element: HTMLElement): string[] => {
    const style = getComputedStyle(element);
    return [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius];
  };
  const show = (config: { prepended?: string, appended?: string }): void => {
    fixture.componentRef.setInput('field', IftaCurrencyField.init('amount', 'Amount', config));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IftaCurrencyFieldComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(IftaCurrencyFieldComponent);
    component = fixture.componentInstance;

    const field = IftaCurrencyField.init('amount', 'Amount', {
      default_value: 50,
      prepended: '$',
      appended: 'USD'
    });
    const control = new UntypedFormControl(50);
    const group = new UntypedFormGroup({ amount: control });

    fixture.componentRef.setInput('field', field);
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('group', group);
    fixture.detectChanges();
  });

  it('should create and configure currency field', () => {
    expect(component).toBeTruthy();
    expect(component.field().config.label).toBe('Amount');
    expect(component.field().config.prepended).toBe('$');
    expect(component.field().config.appended).toBe('USD');
  });

  it('should show dollars, and give a number or null to the form', () => {
    const control = component.control()!;
    const type = (text: string): void => {
      input().focus();
      input().select();
      document.execCommand(text ? 'insertText' : 'delete', false, text);
    };

    expect(fixture.nativeElement.querySelector('p-inputnumber')).toBeNull();
    expect([input().value, input().placeholder]).toEqual(['$50.00', '0.00']);

    type('-1234.123456789');
    expect([input().value, control.value]).toEqual(['-$1,234.123456789', -1234.123456789]);

    type('');
    expect([input().value, control.value]).toEqual(['', null]);
  });

  it('should show a block before and after the field, without the input group of PrimeNG', () => {
    expect(fixture.nativeElement.querySelector('p-inputgroup, p-inputgroup-addon')).toBeNull();
    expect(texts()).toEqual(['$', 'USD']);

    const [before, field, after] = [addons()[0], input(), addons()[1]].map((element) => element.getBoundingClientRect());
    expect(before.right).toBeCloseTo(field.left, 0);
    expect(field.right).toBeCloseTo(after.left, 0);
    expect([before.height, after.height]).toEqual([field.height, field.height]);
  });

  it('should only show the blocks that it has', () => {
    show({ prepended: '$' });
    expect(texts()).toEqual(['$']);

    show({ appended: 'USD' });
    expect(texts()).toEqual(['USD']);

    show({});
    expect(texts()).toEqual([]);
  });

  it('should also show the blocks of a field made by hand, with them in `extra`', () => {
    fixture.componentRef.setInput('field', MCField.initCustom('amount', IftaCurrencyFieldComponent, { label: 'Amount', extra: { prepended: '€' } }));
    fixture.detectChanges();

    expect(texts()).toEqual(['€']);
  });

  it('should only round the two ends of the group', () => {
    const [left, right, all, none] = [['6px', '0px', '0px', '6px'], ['0px', '6px', '6px', '0px'], Array(4).fill('6px'), Array(4).fill('0px')];

    expect([addons()[0], input(), addons()[1]].map(corners)).toEqual([left, none, right]);

    show({ prepended: '$' });
    expect([addons()[0], input()].map(corners)).toEqual([left, right]);

    show({ appended: 'USD' });
    expect([input(), addons()[0]].map(corners)).toEqual([left, right]);

    show({});
    expect(corners(input())).toEqual(all);
  });

  it('should leave the line between the field and each block to the field', () => {
    const borders = (element: HTMLElement): string[] => {
      const { borderLeftWidth, borderRightWidth } = getComputedStyle(element);
      return [borderLeftWidth, borderRightWidth];
    };

    expect(addons().map(borders)).toEqual([['1px', '0px'], ['0px', '1px']]);
  });

  it('should follow the theme of the application', () => {
    fixture.nativeElement.style.cssText = '--p-inputgroup-addon-background: rgb(1, 1, 1); --p-inputgroup-addon-color: rgb(2, 2, 2); --p-inputgroup-addon-border-radius: 9px;';
    const { backgroundColor, color } = getComputedStyle(addons()[0]);

    expect([backgroundColor, color, corners(addons()[0])[0]]).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)', '9px']);
  });
});
