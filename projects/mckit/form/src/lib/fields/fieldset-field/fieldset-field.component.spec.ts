import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { FieldsetField, FieldsetFieldComponent } from './fieldset-field.component';
import { HiddenField } from '../hidden-field/hidden-field.component';

describe('FieldsetFieldComponent', () => {
  let component: FieldsetFieldComponent;
  let fixture: ComponentFixture<FieldsetFieldComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FieldsetFieldComponent],
      providers: [provideNoopAnimations()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FieldsetFieldComponent);
    component = fixture.componentInstance;

    const field = FieldsetField.init('Personal Info', [HiddenField.init('firstName')], { classes: 'my-fieldset' });
    const group = new UntypedFormGroup({
      firstName: new UntypedFormControl('Jane')
    });

    fixture.componentRef.setInput('field', field);
    fixture.componentRef.setInput('group', group);
    fixture.detectChanges();
  });

  it('should create and render fieldset legend', () => {
    expect(component).toBeTruthy();
    expect(component.field().config.label).toBe('Personal Info');
    expect(fixture.nativeElement.textContent).toContain('Personal Info');
  });

  describe('fieldset', () => {
    const one = (selector: string): HTMLElement => fixture.nativeElement.querySelector(selector);

    it('should be a native fieldset, with its title as the legend and its fields', () => {
      expect(one('p-fieldset')).toBeNull();
      expect(one('fieldset > legend').textContent).toBe('Personal Info');
      expect(one('fieldset > .mc-fieldset-form').querySelectorAll('mc-print-field').length).toBe(1);
    });

    it('should have the classes of its configuration around it, or none', () => {
      expect(one('.my-fieldset > fieldset')).not.toBeNull();

      fixture.componentRef.setInput('field', FieldsetField.init('Personal Info', []));
      fixture.detectChanges();
      expect(one('fieldset').parentElement!.className).toBe('');
    });

    it('should have its look in light and dark mode without the theme of the application', () => {
      const look = (): string[] => {
        const box = getComputedStyle(one('fieldset'));
        const legend = getComputedStyle(one('legend'));
        return [box.backgroundColor, box.borderTopColor, box.color, legend.backgroundColor, legend.color];
      };

      fixture.nativeElement.style.colorScheme = 'light';
      expect(look()).toEqual(['rgb(255, 255, 255)', 'rgb(226, 232, 240)', 'rgb(51, 65, 85)', 'rgb(255, 255, 255)', 'rgb(51, 65, 85)']);

      fixture.nativeElement.style.colorScheme = 'dark';
      expect(look()).toEqual(['rgb(24, 24, 27)', 'rgb(63, 63, 70)', 'rgb(255, 255, 255)', 'rgb(24, 24, 27)', 'rgb(255, 255, 255)']);

      const box = getComputedStyle(one('fieldset'));
      const legend = getComputedStyle(one('legend'));
      const title = getComputedStyle(one('.mc-fieldset-title'));
      expect([box.margin, box.padding, box.borderWidth, box.borderRadius]).toEqual(['0px', '0px 16px 16px', '1px', '6px']);
      expect([legend.padding, legend.border]).toEqual(['6px 10px', '1px solid rgba(0, 0, 0, 0)']);
      expect([title.fontSize, title.fontWeight]).toEqual(['14px', '600']);
    });

    it('should follow the theme of the application', () => {
      fixture.nativeElement.style.cssText = `
        --p-content-background: rgb(1, 1, 1); --p-content-border-color: rgb(2, 2, 2); --p-content-color: rgb(3, 3, 3);
        --p-fieldset-border-radius: 0px; --p-fieldset-legend-padding: 5px; --p-fieldset-legend-font-weight: 700;`;
      const box = getComputedStyle(one('fieldset'));

      expect([box.backgroundColor, box.borderTopColor, box.color, box.borderRadius]).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)', 'rgb(3, 3, 3)', '0px']);
      expect(getComputedStyle(one('legend')).padding).toBe('5px');
      expect(getComputedStyle(one('.mc-fieldset-title')).fontWeight).toBe('700');
    });
  });
});
