import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { DialogService, DynamicDialog, DynamicDialogRef } from 'primeng/dynamicdialog';
import { Subject } from 'rxjs';
import { MCFooterModalForm } from './footer-modal-form.component';
import { MCFormModal } from '../form-modal/form-modal.component';
import { MCEventModalForm } from '../../entities/mc-event-modal-form';

describe('MCFooterModalForm', () => {
  let component: MCFooterModalForm;
  let fixture: ComponentFixture<MCFooterModalForm>;
  let dialogServiceSpy: jasmine.SpyObj<DialogService>;
  let dialogRefMock: { close: jasmine.Spy; onChildComponentLoaded: Subject<MCFormModal> };
  let eventSubject: Subject<MCEventModalForm>;
  let formGroupSignal: ReturnType<typeof signal<UntypedFormGroup | undefined>>;

  beforeEach(async () => {
    eventSubject = new Subject<MCEventModalForm>();
    formGroupSignal = signal<UntypedFormGroup | undefined>(
      new UntypedFormGroup({ name: new UntypedFormControl('Alice') })
    );

    dialogServiceSpy = jasmine.createSpyObj('DialogService', ['getInstance']);
    dialogServiceSpy.getInstance.and.returnValue({
      data: { fields: [] }
    } as unknown as DynamicDialog);

    dialogRefMock = {
      close: jasmine.createSpy('close'),
      onChildComponentLoaded: new Subject<MCFormModal>()
    };

    await TestBed.configureTestingModule({
      imports: [MCFooterModalForm],
      providers: [
        { provide: DialogService, useValue: dialogServiceSpy },
        { provide: DynamicDialogRef, useValue: dialogRefMock }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MCFooterModalForm);
    component = fixture.componentInstance;
    fixture.detectChanges();

    dialogRefMock.onChildComponentLoaded.next({
      formComponent: () => ({ formGroup: formGroupSignal }),
      getEventObs: () => eventSubject
    } as unknown as MCFormModal);
    fixture.detectChanges();
  });

  it('should create and bind group and eventObs from child component', () => {
    expect(component).toBeTruthy();
    expect(component.group).toBe(formGroupSignal);
    expect(component.eventObs).toBe(eventSubject);
  });

  it('should emit close event and close dialog on cancel click', () => {
    const events: MCEventModalForm[] = [];
    eventSubject.subscribe(e => events.push(e));

    component.onClickCancel();
    expect(events.length).toBe(1);
    expect(events[0].key).toBe('close');
    expect(dialogRefMock.close).toHaveBeenCalled();
  });

  it('should emit submit event with group value and handle stop-loading event', () => {
    const events: MCEventModalForm[] = [];
    eventSubject.subscribe(e => events.push(e));

    component.onClickSubmit();
    expect(component.isLoading()).toBeTrue();
    expect(events.length).toBe(1);
    expect(events[0].key).toBe('submit');
    expect(events[0].content).toEqual({ name: 'Alice' });

    eventSubject.next({ key: 'stop-loading', content: null });
    expect(component.isLoading()).toBeFalse();
  });

  it('should close dialog if instance data is undefined', () => {
    dialogServiceSpy.getInstance.and.returnValue(undefined);
    component.initConfig();
    expect(dialogRefMock.close).toHaveBeenCalled();
  });

  describe('buttons', () => {
    const buttons = (from: HTMLElement = fixture.nativeElement): HTMLButtonElement[] => Array.from(from.querySelectorAll('button'));
    const named = (name: string): HTMLButtonElement => buttons().find((button) => button.textContent?.trim() === name)!;
    /** What the button has before its text: the name of its icon, or the ring that turns while the form is sent. */
    const drawing = (button: HTMLButtonElement): string => button.querySelector('svg') ? 'ring' : button.querySelector('.pi')?.className.match(/pi-\S+/)?.[0] ?? 'nothing';
    const keys: string[] = [];

    beforeEach(() => {
      keys.length = 0;
      eventSubject.subscribe((event) => keys.push(event.key));
    });

    it('should be plain HTML and not send the form that contains them', () => {
      expect(fixture.nativeElement.querySelector('p-button')).toBeNull();
      expect(buttons().map((button) => [button.type, button.textContent?.trim()])).toEqual([['button', 'Cancel'], ['button', 'Submit']]);
    });

    it('should only have the one that cancels until the form of the dialog is ready', () => {
      const early = TestBed.createComponent(MCFooterModalForm);
      early.detectChanges();

      expect(buttons(early.nativeElement).map((button) => button.textContent?.trim())).toEqual(['Cancel']);
    });

    it('should close the dialog, and tell the application, when the form is cancelled', () => {
      named('Cancel').click();

      expect(keys).toEqual(['close']);
      expect(dialogRefMock.close).toHaveBeenCalledTimes(1);
    });

    it('should let the form be sent only while it is valid and enabled', () => {
      const name = formGroupSignal()!.get('name')!;
      const isOff = (): boolean => {
        fixture.detectChanges();
        return named('Submit').disabled;
      };
      expect(isOff()).toBeFalse();

      name.setValidators(Validators.required);
      name.setValue('');
      expect(isOff()).toBeTrue();

      name.setValue('Alice');
      expect(isOff()).toBeFalse();

      formGroupSignal()!.disable();
      expect(isOff()).toBeTrue();
    });

    it('should send the form once, and show a ring in place of the icon until the application answers', () => {
      const state = (): (boolean | string)[] => {
        fixture.detectChanges();
        return [named('Submit').disabled, drawing(named('Submit'))];
      };
      expect(state()).toEqual([false, 'pi-send']);

      named('Submit').click();
      expect(state()).toEqual([true, 'ring']);

      named('Submit').click();
      expect(keys).toEqual(['submit']);

      eventSubject.next(MCEventModalForm.init('stop-loading'));
      expect(state()).toEqual([false, 'pi-send']);
    });

    it('should send the form once when it is clicked twice before the page shows that it loads, and again after the application answers', () => {
      named('Submit').click();
      named('Submit').click();
      expect(keys).toEqual(['submit']);

      eventSubject.next(MCEventModalForm.init('stop-loading'));
      named('Submit').click();
      expect(keys).toEqual(['submit', 'stop-loading', 'submit']);
    });

    it('should hide the icon and the ring from screen readers, and draw the ring as big as the icon', () => {
      const drawn = (): Element => named('Submit').querySelector('.pi, svg')!;
      expect([drawn().localName, drawn().getAttribute('aria-hidden')]).toEqual(['span', 'true']);

      named('Submit').click();
      fixture.detectChanges();
      const { animationName, height, width } = getComputedStyle(drawn());

      expect([drawn().localName, drawn().getAttribute('aria-hidden'), width, height]).toEqual(['svg', 'true', '14px', '14px']);
      expect(animationName).toMatch(/mc-button-turn$/);
    });

    it('should keep the icon at the left of the text when the page goes from right to left', () => {
      fixture.nativeElement.dir = 'rtl';

      expect(getComputedStyle(named('Submit').querySelector('.pi')!).order).toBe('1');
    });

    it('should have their look without the theme and the Tailwind of the application', () => {
      const look = (name: string): string[] => {
        const { backgroundColor, color, cursor, gap, height } = getComputedStyle(named(name));
        return [backgroundColor, color, height, gap, cursor];
      };

      expect(look('Cancel')).toEqual(['rgb(241, 245, 249)', 'rgb(71, 85, 105)', '35px', '8px', 'pointer']);
      expect(look('Submit')).toEqual(['rgb(16, 185, 129)', 'rgb(255, 255, 255)', '35px', '8px', 'pointer']);
    });

    it('should keep the space between them, which the Tailwind of the application gives', () => {
      expect(buttons().map((button) => button.classList.contains('mr-3'))).toEqual([true, false]);
    });

    it('should follow the theme of the application', () => {
      fixture.nativeElement.style.cssText = `
        --p-button-transition-duration: 0s; --p-button-secondary-background: rgb(1, 1, 1); --p-button-secondary-color: rgb(2, 2, 2);
        --p-button-primary-background: rgb(3, 3, 3); --p-button-padding-x: 20px;`;
      const look = (name: string): string[] => {
        const { backgroundColor, color, paddingLeft } = getComputedStyle(named(name));
        return [backgroundColor, color, paddingLeft];
      };

      expect(look('Cancel')).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)', '20px']);
      expect(look('Submit')).toEqual(['rgb(3, 3, 3)', 'rgb(255, 255, 255)', '20px']);
    });
  });
});
