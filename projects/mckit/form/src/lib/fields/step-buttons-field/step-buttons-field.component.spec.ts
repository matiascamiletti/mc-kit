import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { StepButtonsField, StepButtonsFieldComponent } from './step-buttons-field.component';
import { MCEventForm } from '../../entities/mc-event-form';

describe('StepButtonsFieldComponent', () => {
  let component: StepButtonsFieldComponent;
  let fixture: ComponentFixture<StepButtonsFieldComponent>;
  let eventObs: Subject<MCEventForm>;
  let group: UntypedFormGroup;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StepButtonsFieldComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StepButtonsFieldComponent);
    component = fixture.componentInstance;

    const field = StepButtonsField.init(1, 3);
    group = new UntypedFormGroup({
      stepVal: new UntypedFormControl('ok')
    });
    eventObs = new Subject<MCEventForm>();

    fixture.componentRef.setInput('field', field);
    fixture.componentRef.setInput('group', group);
    fixture.componentRef.setInput('eventObs', eventObs);
    fixture.detectChanges();
  });

  it('should create and emit step-back, step-next, and submit events', () => {
    expect(component).toBeTruthy();
    const events: MCEventForm[] = [];
    eventObs.subscribe(e => events.push(e));

    component.onClickBack();
    expect(events[0].key).toBe('step-back');
    expect(events[0].content).toBe(1);

    component.onClickNext();
    expect(events[1].key).toBe('step-next');
    expect(events[1].content).toBe(1);

    component.onClickFinal();
    expect(component.isLoading()).toBeTrue();
    expect(events[2].key).toBe('submit');
    expect(events[2].content).toEqual({ stepVal: 'ok' });

    eventObs.next(MCEventForm.init('stop-loading'));
    expect(component.isLoading()).toBeFalse();
  });

  describe('buttons', () => {
    const buttons = (): HTMLButtonElement[] => Array.from(fixture.nativeElement.querySelectorAll('button'));
    const named = (name: string): HTMLButtonElement => buttons().find((button) => button.textContent?.trim() === name)!;
    /** What a button has next to its text: the name of its icon, or the ring that turns while the form is sent. */
    const drawing = (button: HTMLButtonElement): string => button.querySelector('svg') ? 'ring' : button.querySelector('.pi')?.className.match(/pi-\S+/)?.[0] ?? 'nothing';
    const state = (): string[] => {
      fixture.detectChanges();
      return buttons().map((button) => `${button.textContent?.trim()} ${drawing(button)}${button.disabled ? ' off' : ''}`);
    };
    const goTo = (index: number, steps = 3): void => fixture.componentRef.setInput('field', StepButtonsField.init(index, steps));
    const events: [string, unknown][] = [];

    beforeEach(() => {
      events.length = 0;
      eventObs.subscribe((event) => events.push([event.key, event.content]));
    });

    it('should be plain HTML and not send the form that contains them', () => {
      const types = [0, 1, 2].map((step) => {
        goTo(step);
        fixture.detectChanges();
        return buttons().map((button) => button.type);
      });

      expect(fixture.nativeElement.querySelector('p-button')).toBeNull();
      expect(types).toEqual([['button'], ['button', 'button'], ['button', 'button']]);
    });

    it('should go back except in the first step, and go on until the last one, which confirms', () => {
      goTo(0);
      expect(state()).toEqual(['Next pi-arrow-right']);
      expect(fixture.nativeElement.querySelector('div')?.firstElementChild?.localName).toBe('span');

      goTo(1);
      expect(state()).toEqual(['Back pi-arrow-left', 'Next pi-arrow-right']);

      goTo(2);
      expect(state()).toEqual(['Back pi-arrow-left', 'Confirm pi-check']);

      goTo(0, 1);
      expect(state()).toEqual(['Confirm pi-check']);
    });

    it('should tell the form which step to leave', () => {
      named('Back').click();
      named('Next').click();

      expect(events).toEqual([['step-back', 1], ['step-next', 1]]);
      expect(state()).toEqual(['Back pi-arrow-left', 'Next pi-arrow-right']);
    });

    it('should go on or confirm only while the form is valid and enabled, and always go back', () => {
      group.get('stepVal')!.setValidators(Validators.required);
      group.get('stepVal')!.setValue('');
      expect(state()).toEqual(['Back pi-arrow-left', 'Next pi-arrow-right off']);

      goTo(2);
      expect(state()).toEqual(['Back pi-arrow-left', 'Confirm pi-check off']);

      group.get('stepVal')!.setValue('ok');
      expect(state()).toEqual(['Back pi-arrow-left', 'Confirm pi-check']);

      group.disable();
      expect(state()).toEqual(['Back pi-arrow-left', 'Confirm pi-check off']);
    });

    it('should send the form once, and show a ring in place of each icon until the application answers', () => {
      goTo(2);
      fixture.detectChanges();

      named('Confirm').click();
      expect(state()).toEqual(['Back ring off', 'Confirm ring off']);

      named('Confirm').click();
      named('Back').click();
      expect(events).toEqual([['submit', { stepVal: 'ok' }]]);

      eventObs.next(MCEventForm.init('stop-loading'));
      expect(state()).toEqual(['Back pi-arrow-left', 'Confirm pi-check']);
    });

    it('should have the icon that goes back at the left of the text, and the others at the right', () => {
      const order = (icon: string): string => getComputedStyle(fixture.nativeElement.querySelector(icon)).order;
      expect([order('.pi-arrow-left'), order('.pi-arrow-right')]).toEqual(['0', '1']);

      goTo(2);
      fixture.detectChanges();
      expect(order('.pi-check')).toBe('1');

      fixture.nativeElement.dir = 'rtl';
      expect([order('.pi-arrow-left'), order('.pi-check')]).toEqual(['1', '-1']);
    });

    it('should keep their width when their row is too narrow, also without the Tailwind of the application', () => {
      const widths = (): number[] => buttons().map((button) => button.getBoundingClientRect().width);

      [1, 2].forEach((step) => {
        goTo(step);
        fixture.detectChanges();
        const row = buttons()[0].parentElement!;
        const wide = widths();
        row.style.cssText = 'display: flex; width: 20px';

        expect(wide.every((width) => width > 40)).withContext(`step ${step}`).toBeTrue();
        expect(widths()).withContext(`step ${step}`).toEqual(wide);
        row.style.cssText = '';
      });
    });

    it('should send the form once, and stay in its step, when the buttons are clicked before the page shows that it loads', () => {
      goTo(2);
      fixture.detectChanges();

      named('Confirm').click();
      named('Confirm').click();
      named('Back').click();

      expect(events).toEqual([['submit', { stepVal: 'ok' }]]);
    });

    it('should not go to another step while it loads, also before the page turns the buttons off', () => {
      goTo(1);
      fixture.detectChanges();
      component.isLoading.set(true);

      named('Next').click();
      named('Back').click();

      expect(events).toEqual([]);
    });

    it('should show the ring in every button, and turn them off, whenever it loads', () => {
      goTo(1);
      component.isLoading.set(true);

      expect(state()).toEqual(['Back ring off', 'Next ring off']);
    });

    it('should hide the icons and the rings from screen readers, and draw the rings as big as the icons', () => {
      const drawings = (): Element[] => buttons().map((button) => button.querySelector('.pi, svg')!);
      const hidden = [0, 1, 2].map((step) => {
        goTo(step);
        fixture.detectChanges();
        return drawings().map((drawing) => `${drawing.localName} ${drawing.getAttribute('aria-hidden')}`);
      });
      expect(hidden).toEqual([['span true'], ['span true', 'span true'], ['span true', 'span true']]);

      component.isLoading.set(true);
      const rings = [0, 1, 2].flatMap((step) => {
        goTo(step);
        fixture.detectChanges();
        return drawings().map((ring) => {
          const { animationName, height, width } = getComputedStyle(ring);
          return [ring.localName, ring.getAttribute('aria-hidden'), width, height, animationName.replace(/^.*_/, '')].join(' ');
        });
      });

      expect(rings).toEqual(Array(5).fill('svg true 14px 14px mc-button-turn'));
    });

    it('should have their look without the theme and the Tailwind of the application', () => {
      const look = (name: string): string[] => {
        const { backgroundColor, color, gap, height } = getComputedStyle(named(name));
        return [backgroundColor, color, height, gap];
      };

      expect(look('Back')).toEqual(['rgb(241, 245, 249)', 'rgb(71, 85, 105)', '35px', '8px']);
      expect(look('Next')).toEqual(['rgb(16, 185, 129)', 'rgb(255, 255, 255)', '35px', '8px']);

      goTo(2);
      fixture.detectChanges();
      expect(look('Confirm')).toEqual(['rgb(16, 185, 129)', 'rgb(255, 255, 255)', '35px', '8px']);
    });

    it('should follow the theme of the application', () => {
      fixture.nativeElement.style.cssText = '--p-button-transition-duration: 0s; --p-button-secondary-background: rgb(1, 1, 1); --p-button-primary-background: rgb(2, 2, 2);';

      expect(['Back', 'Next'].map((name) => getComputedStyle(named(name)).backgroundColor)).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)']);
    });
  });
});
