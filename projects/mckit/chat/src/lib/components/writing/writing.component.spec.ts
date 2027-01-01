import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCWritingComponent } from './writing.component';
import { MCChatService } from '../../services/chat.service';
import { MCEventChatType } from '../../entities/event';

describe('MCWritingComponent', () => {
  let component: MCWritingComponent;
  let fixture: ComponentFixture<MCWritingComponent>;
  let chatService: MCChatService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MCWritingComponent]
    }).compileComponents();

    chatService = TestBed.inject(MCChatService);
    fixture = TestBed.createComponent(MCWritingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit SEND_MESSAGE event and reset input when non-empty', () => {
    const sendSpy = spyOn(chatService, 'sendEvent');

    component.input.setValue('   ');
    component.onClickSend();
    expect(sendSpy).not.toHaveBeenCalled();

    component.input.setValue('Hello World');
    component.onClickSend();
    expect(sendSpy).toHaveBeenCalledWith({
      type: MCEventChatType.SEND_MESSAGE,
      data: 'Hello World'
    });
    expect(component.input.value).toBe('');
  });

  it('should send the message too when Enter is pressed in the field', () => {
    const sendSpy = spyOn(chatService, 'sendEvent');
    component.input.setValue('Hello World');

    fixture.nativeElement.querySelector('input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(sendSpy.calls.allArgs()).toEqual([[{ type: MCEventChatType.SEND_MESSAGE, data: 'Hello World' }]]);
    expect(component.input.value).toBe('');
  });

  describe('button to send', () => {
    const element = (): HTMLElement => fixture.nativeElement;
    const button = (): HTMLButtonElement => element().querySelector('button')!;

    it('should be plain HTML with its name and its icon', () => {
      const icon = button().querySelector('.pi');

      expect(element().querySelector('p-button')).toBeNull();
      expect([button().type, button().getAttribute('aria-label')]).toEqual(['button', 'Send']);
      expect([icon?.className, icon?.getAttribute('aria-hidden')]).toEqual(['mc-button-icon pi pi-send', 'true']);
    });

    it('should send the message once and empty the field when it is clicked', () => {
      const sendSpy = spyOn(chatService, 'sendEvent');
      component.input.setValue('Hello World');

      button().click();

      expect(sendSpy.calls.allArgs()).toEqual([[{ type: MCEventChatType.SEND_MESSAGE, data: 'Hello World' }]]);
      expect(component.input.value).toBe('');
    });

    it('should send nothing when the field is empty', () => {
      const sendSpy = spyOn(chatService, 'sendEvent');

      button().click();

      expect(sendSpy).not.toHaveBeenCalled();
    });

    it('should be round and of the main color, without the theme and the Tailwind of the application', () => {
      const { backgroundColor, borderRadius, borderTopColor, color, fontSize, height, paddingLeft, width } = getComputedStyle(button());

      expect([backgroundColor, borderTopColor, color]).toEqual(['rgb(16, 185, 129)', 'rgb(16, 185, 129)', 'rgb(255, 255, 255)']);
      expect([width, height, borderRadius, fontSize, paddingLeft]).toEqual(['36px', '36px', '50%', '14px', '0px']);
    });

    it('should have an icon as big as the ones of the other buttons, in its center', () => {
      const icon = button().querySelector('.pi')!;
      const [middle, iconMiddle] = [button(), icon].map((target) => {
        const { left, width } = target.getBoundingClientRect();
        return left + width / 2;
      });

      expect(getComputedStyle(icon).fontSize).toBe('14px');
      expect(iconMiddle - middle).toBeCloseTo(0, 1);
    });

    it('should keep its width when the field leaves no room, as the button of PrimeNG did', () => {
      button().parentElement!.style.cssText = 'display: flex; width: 20px;';

      expect(getComputedStyle(button()).width).toBe('36px');
    });

    it('should follow the theme of the application', () => {
      element().style.cssText = `
        --p-button-transition-duration: 0s;
        --p-button-primary-background: rgb(1, 1, 1); --p-button-primary-color: rgb(2, 2, 2); --p-button-icon-only-width: 50px;`;
      const { backgroundColor, color, height, width } = getComputedStyle(button());

      expect([backgroundColor, color, width, height]).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)', '50px', '50px']);
    });
  });

  it('should have the text field of MC Kit', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input.mc-input-text');
    const { borderTopWidth, paddingLeft } = getComputedStyle(input);

    expect(fixture.nativeElement.querySelector('.p-inputtext')).toBeNull();
    expect([borderTopWidth, paddingLeft]).toEqual(['1px', '10px']);
  });
});
