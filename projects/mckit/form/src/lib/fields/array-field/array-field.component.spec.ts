import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormArray, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ArrayField, ArrayFieldComponent } from './array-field.component';
import { HiddenField } from '../hidden-field/hidden-field.component';

describe('ArrayFieldComponent', () => {
  let component: ArrayFieldComponent;
  let fixture: ComponentFixture<ArrayFieldComponent>;
  let group: UntypedFormGroup;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArrayFieldComponent],
      providers: [provideNoopAnimations()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ArrayFieldComponent);
    component = fixture.componentInstance;

    const field = ArrayField.init('items', [HiddenField.init('title', 'DefaultTitle')], {
      labelAddButton: 'Add Item',
      labelTitlePanel: 'Item Panel',
      allow_order: true,
      allow_add: true
    });

    group = new UntypedFormGroup({
      items: new FormArray([])
    });

    fixture.componentRef.setInput('field', field);
    fixture.componentRef.setInput('group', group);
    fixture.detectChanges();
  });

  it('should create and initialize ArrayField config properly', () => {
    expect(component).toBeTruthy();
    expect(component.field().config.is_array).toBeTrue();
    expect(component.field().config.allow_add).toBeTrue();
  });

  it('should add, reorder, and remove rows in formArray', () => {
    component.onClickAdd();
    component.onClickAdd();
    expect(component.formArray().length).toBe(2);

    component.formArray().at(0).get('title')?.setValue('First');
    component.formArray().at(1).get('title')?.setValue('Second');

    component.moveItem(0, 1);
    expect(component.formArray().at(0).get('title')?.value).toBe('Second');
    expect(component.formArray().at(1).get('title')?.value).toBe('First');

    // Out-of-bounds move should do nothing
    component.moveItem(0, -1);
    expect(component.formArray().at(0).get('title')?.value).toBe('Second');

    component.onClickRemove(0);
    expect(component.formArray().length).toBe(1);
    expect(component.formArray().at(0).get('title')?.value).toBe('First');
  });

  it('should create FormArray if group control is not already a FormArray', () => {
    group.setControl('items', new UntypedFormControl(null));
    component.onClickAdd();
    expect(group.get('items') instanceof FormArray).toBeTrue();
    expect((group.get('items') as FormArray).length).toBe(1);
  });

  describe('buttons', () => {
    const buttons = (): HTMLButtonElement[] => Array.from(fixture.nativeElement.querySelectorAll('button'));
    const name = (button: HTMLButtonElement): string => button.getAttribute('aria-label') ?? button.textContent?.trim() ?? '';
    const named = (wanted: string): HTMLButtonElement[] => buttons().filter((button) => name(button) === wanted);
    const titles = (): string[] => component.formArray().controls.map((row) => row.get('title')?.value);
    const show = (data: Parameters<typeof ArrayField.init>[2]): void => {
      fixture.componentRef.setInput('field', ArrayField.init('items', [HiddenField.init('title', 'DefaultTitle')], data));
      fixture.detectChanges();
    };

    beforeEach(() => {
      ['First', 'Second', 'Third'].forEach((title, index) => {
        component.onClickAdd();
        component.formArray().at(index).get('title')?.setValue(title);
      });
      fixture.detectChanges();
    });

    it('should be plain HTML, each one with its name, and not send the form that contains them', () => {
      const ofARow = ['Move up', 'Move down', 'Remove'];

      expect(fixture.nativeElement.querySelector('p-button')).toBeNull();
      expect(buttons().map(name)).toEqual([...ofARow, ...ofARow, ...ofARow, 'Add Item']);
      expect(buttons().every((button) => button.type === 'button')).toBeTrue();
    });

    it('should move a row up or down, except the first one up and the last one down', () => {
      expect(named('Move up').map((button) => button.disabled)).toEqual([true, false, false]);
      expect(named('Move down').map((button) => button.disabled)).toEqual([false, false, true]);

      named('Move down')[0].click();
      fixture.detectChanges();
      expect(titles()).toEqual(['Second', 'First', 'Third']);

      named('Move up')[2].click();
      fixture.detectChanges();
      expect(titles()).toEqual(['Second', 'Third', 'First']);

      named('Move up')[0].click();
      expect(titles()).toEqual(['Second', 'Third', 'First']);
    });

    it('should remove its row', () => {
      named('Remove')[1].click();
      fixture.detectChanges();

      expect(titles()).toEqual(['First', 'Third']);
      expect(named('Remove').length).toBe(2);
    });

    it('should add a row at the end', () => {
      named('Add Item')[0].click();
      fixture.detectChanges();

      expect(titles()).toEqual(['First', 'Second', 'Third', 'DefaultTitle']);
    });

    it('should have its icon before its text in the one that adds, and a default text', () => {
      const [icon, text] = Array.from(named('Add Item')[0].children);
      expect([icon.className, icon.getAttribute('aria-hidden')]).toEqual(['mc-button-icon pi pi-plus-circle', 'true']);
      expect([text.className, text.textContent, named('Add Item')[0].getAttribute('aria-label')]).toEqual(['mc-button-label', 'Add Item', null]);

      show({});
      expect(named('Add row').length).toBe(1);
    });

    it('should have the icon of what each one does, hidden from screen readers', () => {
      const icons = buttons().map((button) => button.querySelector('.pi')!);

      expect(icons.slice(0, 3).map((icon) => icon.className)).toEqual(['mc-button-icon pi pi-arrow-up', 'mc-button-icon pi pi-arrow-down', 'mc-button-icon pi pi-trash']);
      expect(icons.every((icon) => icon.getAttribute('aria-hidden') === 'true')).toBeTrue();
    });

    it('should keep the icon of the one that adds at the left of the text when the page goes from right to left', () => {
      fixture.nativeElement.dir = 'rtl';

      expect(getComputedStyle(named('Add Item')[0].querySelector('.pi')!).order).toBe('1');
    });

    it('should be as wide as the buttons with only an icon when the one that adds has no text', () => {
      show({ labelAddButton: '' });
      const add = buttons().at(-1)!;

      expect([add.childElementCount, getComputedStyle(add).width, getComputedStyle(add).height]).toEqual([1, '36px', '35px']);
      expect(add.getAttribute('aria-label')).toBe('Add row');
    });

    it('should not have the ones that the configuration turns off', () => {
      show({ allow_order: false, allow_add: false });

      expect(buttons().map(name)).toEqual(['Remove', 'Remove', 'Remove']);
    });

    it('should keep their width when their row is too narrow, also without the Tailwind of the application', () => {
      const ofTheFirstRow = buttons().slice(0, 3);
      ofTheFirstRow[0].parentElement!.style.cssText = 'display: flex; width: 20px';

      expect(ofTheFirstRow.map((button) => getComputedStyle(button).width)).toEqual(['36px', '36px', '36px']);
    });

    it('should have their look without the theme and the Tailwind of the application', () => {
      const look = (button: HTMLButtonElement): string[] => {
        const { backgroundColor, borderRadius, color, height, width } = getComputedStyle(button);
        return [backgroundColor, color, width, height, borderRadius];
      };

      expect(['Move up', 'Move down'].map((name) => look(named(name)[1]))).toEqual(Array(2).fill(['rgba(0, 0, 0, 0)', 'rgb(100, 116, 139)', '36px', '36px', '50%']));
      expect(look(named('Remove')[0])).toEqual(['rgba(0, 0, 0, 0)', 'rgb(239, 68, 68)', '36px', '36px', '50%']);
      expect(look(named('Add Item')[0]).filter((_, index) => index !== 2)).toEqual(['rgba(0, 0, 0, 0)', 'rgb(16, 185, 129)', '35px', '6px']);
      expect(getComputedStyle(named('Move up')[0]).opacity).toBe('0.6');
    });

    it('should follow the theme of the application', () => {
      fixture.nativeElement.style.cssText = `
        --p-button-transition-duration: 0s; --p-button-text-secondary-color: rgb(1, 1, 1); --p-button-text-danger-color: rgb(2, 2, 2);
        --p-button-link-color: rgb(3, 3, 3); --p-button-icon-only-width: 40px;`;
      const look = (button: HTMLButtonElement): string[] => [getComputedStyle(button).color, getComputedStyle(button).width];

      expect([named('Move down')[0], named('Remove')[0]].map(look)).toEqual([['rgb(1, 1, 1)', '40px'], ['rgb(2, 2, 2)', '40px']]);
      expect(getComputedStyle(named('Add Item')[0]).color).toBe('rgb(3, 3, 3)');
    });
  });

  describe('panel', () => {
    const all = (selector: string): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll(selector));
    const show = (data: Parameters<typeof ArrayField.init>[2]): void => {
      fixture.componentRef.setInput('field', ArrayField.init('items', [HiddenField.init('title', 'DefaultTitle')], data));
      fixture.detectChanges();
    };

    beforeEach(() => {
      component.onClickAdd();
      component.onClickAdd();
      fixture.detectChanges();
    });

    it('should be plain HTML, one for each row, with its title, its buttons and its fields', () => {
      expect(fixture.nativeElement.querySelector('p-panel')).toBeNull();
      expect(all('.mc-panel').length).toBe(2);
      expect(all('.mc-panel-title').map((title) => title.textContent)).toEqual(['Item Panel', 'Item Panel']);
      expect(all('.mc-panel-header').map((header) => header.querySelectorAll('button').length)).toEqual([3, 3]);
      expect(all('.mc-panel-content mc-print-field').length).toBe(2);
    });

    it('should give its title to screen readers as the name of the region with the fields', () => {
      const names = (): (string | null)[][] => all('.mc-panel-content').map((content) => [content.getAttribute('role'), content.getAttribute('aria-label')]);
      expect(names()).toEqual(Array(2).fill(['region', 'Item Panel']));

      show({});
      expect(all('.mc-panel-title').length).toBe(0);
      expect(names()).toEqual(Array(2).fill([null, null]));
    });

    it('should have its look without the theme and the Tailwind of the application', () => {
      const panel = getComputedStyle(all('.mc-panel')[0]);
      const header = getComputedStyle(all('.mc-panel-header')[0]);
      const title = getComputedStyle(all('.mc-panel-title')[0]);

      expect([panel.backgroundColor, panel.color, panel.border, panel.borderRadius]).toEqual(['rgb(255, 255, 255)', 'rgb(51, 65, 85)', '1px solid rgb(226, 232, 240)', '6px']);
      expect([header.display, header.justifyContent, header.alignItems, header.padding, header.borderWidth]).toEqual(['flex', 'space-between', 'center', '16px', '0px']);
      expect([title.fontSize, title.fontWeight]).toEqual(['14px', '600']);
      expect(getComputedStyle(all('.mc-panel-content')[0]).padding).toBe('0px 16px 16px');
    });

    it('should have its dark look when the page is dark', () => {
      fixture.nativeElement.style.colorScheme = 'dark';
      const panel = getComputedStyle(all('.mc-panel')[0]);

      expect([panel.backgroundColor, panel.color, panel.borderTopColor]).toEqual(['rgb(24, 24, 27)', 'rgb(255, 255, 255)', 'rgb(63, 63, 70)']);
    });

    it('should follow the theme of the application', () => {
      fixture.nativeElement.style.cssText = `
        --p-content-background: rgb(1, 1, 1); --p-content-border-color: rgb(2, 2, 2); --p-panel-border-radius: 0px;
        --p-panel-header-padding: 5px; --p-panel-title-font-weight: 700; --p-panel-content-padding: 7px;`;
      const panel = getComputedStyle(all('.mc-panel')[0]);

      expect([panel.backgroundColor, panel.borderTopColor, panel.borderRadius]).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)', '0px']);
      expect(getComputedStyle(all('.mc-panel-header')[0]).padding).toBe('5px');
      expect(getComputedStyle(all('.mc-panel-title')[0]).fontWeight).toBe('700');
      expect(getComputedStyle(all('.mc-panel-content')[0]).padding).toBe('7px');
    });
  });
});
