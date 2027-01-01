import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UntypedFormGroup } from '@angular/forms';
import { DividerField, DividerFieldComponent } from './divider-field.component';

describe('DividerFieldComponent', () => {
  let component: DividerFieldComponent;
  let fixture: ComponentFixture<DividerFieldComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DividerFieldComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DividerFieldComponent);
    component = fixture.componentInstance;

    const field = DividerField.init('Section Header');
    fixture.componentRef.setInput('field', field);
    fixture.componentRef.setInput('group', new UntypedFormGroup({}));
    fixture.detectChanges();
  });

  it('should create and render divider label', () => {
    expect(component).toBeTruthy();
    expect(component.field().config.no_control).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('Section Header');
  });

  describe('divider', () => {
    const divider = (): HTMLElement => fixture.nativeElement.querySelector('.mc-divider');
    const content = (): HTMLElement => divider().querySelector('.mc-divider-content')!;

    it('should be plain HTML, and a separator for screen readers', () => {
      expect(fixture.nativeElement.querySelector('p-divider')).toBeNull();
      expect(divider().getAttribute('role')).toBe('separator');
      expect(content().textContent).toBe('Section Header');
    });

    it('should have its text in the center, over the line', () => {
      divider().style.width = '500px';
      const box = divider().getBoundingClientRect();
      const text = content().getBoundingClientRect();
      const line = getComputedStyle(divider(), '::before');

      expect(text.left - box.left).toBeCloseTo(box.right - text.right, 0);
      expect(text.width).toBeLessThan(box.width);
      expect([line.position, line.width, line.borderTopWidth, line.borderTopStyle]).toEqual(['absolute', '500px', '1px', 'solid']);
      expect(parseFloat(line.top)).toBeCloseTo(box.height / 2, 0);
      expect(getComputedStyle(content()).zIndex).toBe('1');
    });

    it('should have its look in light and dark mode without the theme of the application', () => {
      const look = (): string[] => {
        const { backgroundColor, color } = getComputedStyle(content());
        return [getComputedStyle(divider(), '::before').borderTopColor, backgroundColor, color];
      };

      fixture.nativeElement.style.colorScheme = 'light';
      expect(look()).toEqual(['rgb(226, 232, 240)', 'rgb(255, 255, 255)', 'rgb(51, 65, 85)']);

      fixture.nativeElement.style.colorScheme = 'dark';
      expect(look()).toEqual(['rgb(63, 63, 70)', 'rgb(24, 24, 27)', 'rgb(255, 255, 255)']);

      expect([getComputedStyle(divider()).margin, getComputedStyle(content()).padding]).toEqual(['14px 0px', '0px 6px']);
    });

    it('should follow the theme of the application', () => {
      fixture.nativeElement.style.cssText = `
        --p-content-border-color: rgb(1, 1, 1); --p-content-background: rgb(2, 2, 2); --p-text-color: rgb(3, 3, 3);
        --p-divider-horizontal-margin: 5px 0px;`;

      expect(getComputedStyle(divider(), '::before').borderTopColor).toBe('rgb(1, 1, 1)');
      expect([getComputedStyle(content()).backgroundColor, getComputedStyle(content()).color]).toEqual(['rgb(2, 2, 2)', 'rgb(3, 3, 3)']);
      expect(getComputedStyle(divider()).margin).toBe('5px 0px');
    });
  });
});
