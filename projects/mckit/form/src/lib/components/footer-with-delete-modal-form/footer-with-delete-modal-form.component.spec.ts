import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { DialogService, DynamicDialog, DynamicDialogRef } from 'primeng/dynamicdialog';
import { Subject } from 'rxjs';
import { MCFooterWithDeleteModalForm } from './footer-with-delete-modal-form.component';
import { MCFormModal } from '../form-modal/form-modal.component';
import { MCEventModalForm } from '../../entities/mc-event-modal-form';

describe('MCFooterWithDeleteModalForm', () => {
  let component: MCFooterWithDeleteModalForm;
  let fixture: ComponentFixture<MCFooterWithDeleteModalForm>;
  let dialogServiceSpy: jasmine.SpyObj<DialogService>;
  let dialogRefMock: { close: jasmine.Spy; onChildComponentLoaded: Subject<MCFormModal> };
  let eventSubject: Subject<MCEventModalForm>;

  beforeEach(async () => {
    eventSubject = new Subject<MCEventModalForm>();
    const formGroupSignal = signal<UntypedFormGroup | undefined>(
      new UntypedFormGroup({ id: new UntypedFormControl(42) })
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
      imports: [MCFooterWithDeleteModalForm],
      providers: [
        { provide: DialogService, useValue: dialogServiceSpy },
        { provide: DynamicDialogRef, useValue: dialogRefMock }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MCFooterWithDeleteModalForm);
    component = fixture.componentInstance;
    fixture.detectChanges();

    dialogRefMock.onChildComponentLoaded.next({
      formComponent: () => ({ formGroup: formGroupSignal }),
      getEventObs: () => eventSubject
    } as unknown as MCFormModal);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit delete event with group value on onClickDelete', () => {
    const events: MCEventModalForm[] = [];
    eventSubject.subscribe(e => events.push(e));

    component.onClickDelete();
    expect(events.length).toBe(1);
    expect(events[0].key).toBe('delete');
    expect(events[0].content).toEqual({ id: 42 });
  });

  describe('buttons', () => {
    const buttons = (): HTMLButtonElement[] => Array.from(fixture.nativeElement.querySelectorAll('button'));
    const named = (name: string): HTMLButtonElement => buttons().find((button) => button.textContent?.trim() === name)!;
    const events: [string, unknown][] = [];

    beforeEach(() => {
      events.length = 0;
      eventSubject.subscribe((event) => events.push([event.key, event.content]));
    });

    it('should be plain HTML and not send the form that contains them', () => {
      expect(fixture.nativeElement.querySelector('p-button')).toBeNull();
      expect(buttons().map((button) => [button.type, button.textContent?.trim()])).toEqual([['button', 'Delete'], ['button', 'Cancel'], ['button', 'Submit']]);
    });

    it('should ask the application to delete, with the values of the form', () => {
      named('Delete').click();

      expect(events).toEqual([['delete', { id: 42 }]]);
      expect(dialogRefMock.close).not.toHaveBeenCalled();
    });

    it('should cancel and send the form as the footer without the one that deletes', () => {
      named('Submit').click();
      fixture.detectChanges();
      expect([named('Submit').disabled, !!named('Submit').querySelector('svg'), !!named('Submit').querySelector('.pi-send')]).toEqual([true, true, false]);

      eventSubject.next(MCEventModalForm.init('stop-loading'));
      fixture.detectChanges();
      expect([named('Submit').disabled, !!named('Submit').querySelector('svg'), !!named('Submit').querySelector('.pi-send')]).toEqual([false, false, true]);

      named('Cancel').click();
      expect(events.map(([key]) => key)).toEqual(['submit', 'stop-loading', 'close']);
      expect(dialogRefMock.close).toHaveBeenCalledTimes(1);
    });

    it('should send the form once when it is clicked twice before the page shows that it loads, and still let it be deleted', () => {
      named('Submit').click();
      named('Submit').click();
      named('Delete').click();

      expect(events.map(([key]) => key)).toEqual(['submit', 'delete']);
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

    it('should let the form be sent only while it is valid and enabled, and always be cancelled or deleted', () => {
      const form = component.group!()!;
      const off = (): boolean[] => {
        fixture.detectChanges();
        return ['Delete', 'Cancel', 'Submit'].map((name) => named(name).disabled);
      };
      expect(off()).toEqual([false, false, false]);

      form.get('id')!.setValidators(Validators.required);
      form.get('id')!.setValue(null);
      expect(off()).toEqual([false, false, true]);

      form.get('id')!.setValue(42);
      expect(off()).toEqual([false, false, false]);

      form.disable();
      expect(off()).toEqual([false, false, true]);
    });

    it('should have their look without the theme and the Tailwind of the application, in red the one that deletes', () => {
      const look = (name: string): string[] => {
        const { backgroundColor, borderTopColor, color, height } = getComputedStyle(named(name));
        return [backgroundColor, borderTopColor, color, height];
      };

      expect(look('Delete')).toEqual(['rgb(239, 68, 68)', 'rgb(239, 68, 68)', 'rgb(255, 255, 255)', '35px']);
      expect(look('Cancel')).toEqual(['rgb(241, 245, 249)', 'rgb(241, 245, 249)', 'rgb(71, 85, 105)', '35px']);
      expect(look('Submit')).toEqual(['rgb(16, 185, 129)', 'rgb(16, 185, 129)', 'rgb(255, 255, 255)', '35px']);
    });

    it('should keep the space between them, which the Tailwind of the application gives', () => {
      expect(buttons().map((button) => button.classList.contains('mr-3'))).toEqual([true, true, false]);
    });

    it('should follow the theme of the application', () => {
      fixture.nativeElement.style.cssText = '--p-button-transition-duration: 0s; --p-button-danger-background: rgb(1, 1, 1); --p-button-danger-color: rgb(2, 2, 2);';
      const { backgroundColor, color } = getComputedStyle(named('Delete'));

      expect([backgroundColor, color]).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)']);
    });
  });
});
