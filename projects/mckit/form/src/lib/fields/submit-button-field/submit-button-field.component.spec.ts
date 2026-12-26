import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { SubmitButtonField, SubmitButtonFieldComponent } from './submit-button-field.component';
import { MCEventForm } from '../../entities/mc-event-form';

describe('SubmitButtonFieldComponent', () => {
  let component: SubmitButtonFieldComponent;
  let fixture: ComponentFixture<SubmitButtonFieldComponent>;
  let eventObs: Subject<MCEventForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubmitButtonFieldComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubmitButtonFieldComponent);
    component = fixture.componentInstance;

    const field = SubmitButtonField.init('save-btn', 'Save Changes', { icon: 'pi pi-save' });
    const group = new UntypedFormGroup({
      name: new UntypedFormControl('Test')
    });
    eventObs = new Subject<MCEventForm>();

    fixture.componentRef.setInput('field', field);
    fixture.componentRef.setInput('group', group);
    fixture.componentRef.setInput('eventObs', eventObs);
    fixture.detectChanges();
  });

  it('should create, emit event on click, and stop loading on stop-loading event', () => {
    expect(component).toBeTruthy();
    const events: MCEventForm[] = [];
    eventObs.subscribe(e => events.push(e));

    component.onClick();
    expect(component.isLoading()).toBeTrue();
    expect(events.length).toBe(1);
    expect(events[0].key).toBe('save-btn');
    expect(events[0].content).toEqual({ name: 'Test' });

    eventObs.next(MCEventForm.init('stop-loading'));
    expect(component.isLoading()).toBeFalse();
  });

  describe('button', () => {
    const button = (): HTMLButtonElement => fixture.nativeElement.querySelector('button');
    /** What the button has before its text: the name of its icon, or the ring that turns while the form is sent. */
    const drawing = (): string => button().querySelector('svg') ? 'ring' : button().querySelector('.pi')?.className.match(/pi-\S+/)?.[0] ?? 'nothing';
    const show = (label: string, icon?: string): void => {
      fixture.componentRef.setInput('field', SubmitButtonField.init('save-btn', label, { icon }));
      fixture.detectChanges();
    };

    it('should be plain HTML, with the text and the icon of the configuration, and not send the form by itself', () => {
      expect(fixture.nativeElement.querySelector('p-button')).toBeNull();
      expect([button().type, button().textContent?.trim(), drawing()]).toEqual(['button', 'Save Changes', 'pi-save']);
      expect(button().firstElementChild?.getAttribute('aria-hidden')).toBe('true');
    });

    it('should have only the text when the configuration has no icon', () => {
      show('Save');

      expect([button().textContent?.trim(), button().childElementCount, button().classList.contains('mc-button-icon-only')]).toEqual(['Save', 0, false]);
    });

    it('should be as wide as the buttons with only an icon when the configuration has no text', () => {
      show('', 'pi pi-check');

      expect([button().textContent?.trim(), drawing(), getComputedStyle(button()).width, getComputedStyle(button()).height]).toEqual(['', 'pi-check', '36px', '35px']);
    });

    it('should keep a name for screen readers when the configuration has no text', () => {
      expect(button().getAttribute('aria-label')).toBeNull();

      show('', 'pi pi-check');

      expect(button().getAttribute('aria-label')).toBe('Submit');
    });

    it('should be enabled only while the form is valid and enabled', () => {
      const group = component.group();
      const isOff = (): boolean => {
        fixture.detectChanges();
        return button().disabled;
      };
      expect(isOff()).toBeFalse();

      group.get('name')!.setValidators(Validators.required);
      group.get('name')!.setValue('');
      expect(isOff()).toBeTrue();

      group.get('name')!.setValue('Test');
      expect(isOff()).toBeFalse();

      group.disable();
      expect(isOff()).toBeTrue();
    });

    it('should send the form once, and show a ring in place of the icon until the application answers', () => {
      const events: MCEventForm[] = [];
      eventObs.subscribe((event) => events.push(event));
      const state = (): (boolean | string)[] => {
        fixture.detectChanges();
        return [button().disabled, drawing()];
      };
      expect(state()).toEqual([false, 'pi-save']);

      button().click();
      expect(state()).toEqual([true, 'ring']);

      button().click();
      expect(events.map(({ key, content }) => [key, content])).toEqual([['save-btn', { name: 'Test' }]]);

      eventObs.next(MCEventForm.init('stop-loading'));
      expect(state()).toEqual([false, 'pi-save']);
    });

    it('should send the form once when it is clicked twice before the page shows that it loads, and again after the application answers', () => {
      const keys: string[] = [];
      eventObs.subscribe(({ key }) => keys.push(key));

      button().click();
      button().click();
      expect(keys).toEqual(['save-btn']);

      eventObs.next(MCEventForm.init('stop-loading'));
      button().click();
      expect(keys).toEqual(['save-btn', 'stop-loading', 'save-btn']);
    });

    it('should hide the icon and the ring from screen readers, and draw the ring as big as the icon', () => {
      const drawn = (): Element => button().querySelector('.pi, svg')!;
      expect([drawn().localName, drawn().getAttribute('aria-hidden')]).toEqual(['span', 'true']);

      button().click();
      fixture.detectChanges();
      const { animationName, height, width } = getComputedStyle(drawn());

      expect([drawn().localName, drawn().getAttribute('aria-hidden'), width, height]).toEqual(['svg', 'true', '14px', '14px']);
      expect(animationName).toMatch(/mc-button-turn$/);
    });

    it('should keep the icon at the left of the text when the page goes from right to left', () => {
      fixture.nativeElement.dir = 'rtl';

      expect(getComputedStyle(button().querySelector('.pi')!).order).toBe('1');
    });

    it('should get as narrow as its longest word when its row is too narrow, and no more, also without the Tailwind of the application', () => {
      show('Save all the changes', 'pi pi-save');
      const wide = button().getBoundingClientRect();
      button().parentElement!.style.cssText = 'display: flex; width: 20px';
      const narrow = button().getBoundingClientRect();

      expect(narrow.width).toBeLessThan(wide.width);
      expect(narrow.height).toBeGreaterThan(wide.height);
      expect(button().scrollWidth).toBe(button().clientWidth);
    });

    it('should keep its width when it has only an icon and its row is too narrow', () => {
      show('', 'pi pi-save');
      button().parentElement!.style.cssText = 'display: flex; width: 20px';

      expect(getComputedStyle(button()).width).toBe('36px');
    });

    it('should have its look without the theme and the Tailwind of the application', () => {
      const { backgroundColor, color, cursor, fontSize, fontWeight, gap, height, paddingLeft } = getComputedStyle(button());

      expect([backgroundColor, color, cursor]).toEqual(['rgb(16, 185, 129)', 'rgb(255, 255, 255)', 'pointer']);
      expect([height, paddingLeft, gap, fontSize, fontWeight]).toEqual(['35px', '10px', '8px', '14px', '500']);
    });

    it('should follow the theme of the application', () => {
      fixture.nativeElement.style.cssText = '--p-button-transition-duration: 0s; --p-button-primary-background: rgb(1, 1, 1); --p-button-primary-color: rgb(2, 2, 2);';
      const { backgroundColor, color } = getComputedStyle(button());

      expect([backgroundColor, color]).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)']);
    });
  });
});
