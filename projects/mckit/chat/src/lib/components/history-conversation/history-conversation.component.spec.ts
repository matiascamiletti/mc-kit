import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { By } from '@angular/platform-browser';
import { MCHistoryConversationComponent } from './history-conversation.component';
import { MCHistoryFooterDirective } from '../../directives/history-footer.directive';
import { MCHistoryEmptyDirective } from '../../directives/history-empty.directive';
import { MCConversation } from '../../entities/conversation';
import { MCMessageChatSide, MCMessageChatType } from '../../entities/message';
import { MCChatService } from '../../services/chat.service';
import { MCEventChatType } from '../../entities/event';

@Component({
  selector: 'test-host-projected-footer',
  imports: [MCHistoryConversationComponent, MCHistoryFooterDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <mc-history-conversation [conversations]="conversations">
      <div footer class="test-custom-footer">Custom Projected Footer Content</div>
    </mc-history-conversation>
  `
})
class TestHostProjectedFooterComponent {
  conversations: MCConversation[] = [
    {
      id: '1',
      title: 'Conversation 1',
      messages: [
        {
          id: '101',
          content: 'Hello there',
          type: MCMessageChatType.TEXT,
          side: MCMessageChatSide.LEFT,
          createdAt: new Date().toISOString()
        }
      ]
    },
    {
      id: '2',
      title: 'Conversation 2',
      messages: []
    }
  ];
}

@Component({
  selector: 'test-host-directive-footer',
  imports: [MCHistoryConversationComponent, MCHistoryFooterDirective, MCHistoryEmptyDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <mc-history-conversation [conversations]="conversations">
      <div mcHistoryFooter class="test-directive-footer">Directive Footer Content</div>
      <ng-template mcHistoryEmpty>Empty</ng-template>
    </mc-history-conversation>
  `
})
class TestHostDirectiveFooterComponent {
  conversations: MCConversation[] = [
    {
      id: '1',
      title: 'Conversation 1',
      messages: []
    }
  ];
}

describe('MCHistoryConversationComponent', () => {
  let component: MCHistoryConversationComponent;
  let fixture: ComponentFixture<MCHistoryConversationComponent>;
  let chatService: MCChatService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        MCHistoryConversationComponent,
        TestHostProjectedFooterComponent,
        TestHostDirectiveFooterComponent
      ]
    }).compileComponents();

    chatService = TestBed.inject(MCChatService);
    fixture = TestBed.createComponent(MCHistoryConversationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should contain a scrollable container with overflow-y-auto', () => {
    const scrollEl = fixture.debugElement.query(By.css('.overflow-y-auto'));
    expect(scrollEl).toBeTruthy();
    expect(scrollEl.nativeElement.classList.contains('overflow-y-auto')).toBeTrue();
  });

  it('should project a custom footer via [footer]', () => {
    const hostFixture = TestBed.createComponent(TestHostProjectedFooterComponent);
    hostFixture.detectChanges();

    const footerEl = hostFixture.debugElement.query(By.css('.test-custom-footer'));
    expect(footerEl).toBeTruthy();
    expect(footerEl.nativeElement.textContent).toContain('Custom Projected Footer Content');
  });

  it('should render a custom footer via mcHistoryFooter directive', () => {
    const hostFixture = TestBed.createComponent(TestHostDirectiveFooterComponent);
    hostFixture.detectChanges();

    const footerEl = hostFixture.debugElement.query(By.css('.test-directive-footer'));
    expect(footerEl).toBeTruthy();
    expect(footerEl.nativeElement.textContent).toContain('Directive Footer Content');
  });

  it('should show a large round avatar of each user: the photo or, when there is none, the initials', () => {
    fixture.componentRef.setInput('conversations', [
      { id: '1', messages: [], user: { firstname: 'Jane', lastname: 'Doe', photo: 'data:,photo' } },
      { id: '2', messages: [], user: { firstname: 'John', lastname: 'Smith', photo: '' } },
      { id: '3', messages: [] }
    ]);
    fixture.detectChanges();

    const avatars: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('mc-avatar'));
    expect(avatars.map(avatar => avatar.textContent!.trim())).toEqual(['', 'JS', 'C']);
    expect(avatars.map(avatar => avatar.querySelector('img')?.getAttribute('src'))).toEqual(['data:,photo', undefined, undefined]);
    expect(avatars[0].querySelector('img')!.getAttribute('alt')).toBe('JD');
    avatars.forEach(avatar => {
      const { width, borderRadius } = getComputedStyle(avatar.firstElementChild!);
      expect([width, borderRadius]).toEqual(['42px', '50%']);
      expect(avatar).toHaveClass('mr-3');
    });

    fixture.componentRef.setInput('disablePhoto', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('mc-avatar')).toBeNull();
  });

  it('should compute initials and titles and emit chat events', () => {
    expect(component.getInitials({ messages: [], user: { firstname: 'john', lastname: 'doe' } })).toBe('JD');
    expect(component.getInitials({ messages: [], user: {} })).toBe('U');
    expect(component.getInitials({ messages: [] })).toBe('C');

    expect(component.getTitle({ title: 'My Chat', messages: [] })).toBe('My Chat');
    expect(component.getTitle({ user: { firstname: 'Jane', lastname: 'Doe' }, messages: [] })).toBe('Jane Doe');
    expect(component.getTitle({ messages: [] })).toBe('Conversation');

    const sendSpy = spyOn(chatService, 'sendEvent');
    const conv: MCConversation = { id: 'c1', messages: [] };
    component.onSelect(conv);
    expect(sendSpy).toHaveBeenCalledWith({ type: MCEventChatType.CLICK_CHAT, data: conv });

    component.onNew();
    expect(sendSpy).toHaveBeenCalledWith({ type: MCEventChatType.NEW_CHAT, data: {} });
  });

  describe('button of a new chat', () => {
    const element = (): HTMLElement => fixture.nativeElement;
    const button = (): HTMLButtonElement => element().querySelector('h2 + button')!;

    it('should be plain HTML with its name and its icon', () => {
      const icon = button().querySelector('.pi');

      expect(element().querySelector('p-button')).toBeNull();
      expect([button().type, button().getAttribute('aria-label')]).toEqual(['button', 'New chat']);
      expect([icon?.className, icon?.getAttribute('aria-hidden')]).toEqual(['mc-button-icon pi pi-plus', 'true']);
    });

    it('should ask for a new chat once when it is clicked', () => {
      const sendSpy = spyOn(chatService, 'sendEvent');

      button().click();

      expect(sendSpy.calls.allArgs()).toEqual([[{ type: MCEventChatType.NEW_CHAT, data: {} }]]);
    });

    it('should not be there when it is turned off', () => {
      fixture.componentRef.setInput('disableNewButton', true);
      fixture.detectChanges();

      expect(element().querySelector('button')).toBeNull();
    });

    it('should be round and without a background, without the theme and the Tailwind of the application', () => {
      const { backgroundColor, borderRadius, color, fontSize, height, paddingLeft, width } = getComputedStyle(button());

      expect([backgroundColor, color]).toEqual(['rgba(0, 0, 0, 0)', 'rgb(16, 185, 129)']);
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

    it('should keep its width when the title leaves no room, as the button of PrimeNG did', () => {
      button().parentElement!.style.cssText = 'display: flex; width: 20px;';

      expect(getComputedStyle(button()).width).toBe('36px');
    });

    it('should follow the theme of the application', () => {
      element().style.cssText = `
        --p-button-transition-duration: 0s;
        --p-button-text-primary-color: rgb(1, 1, 1); --p-button-icon-only-width: 50px;`;
      const { color, height, width } = getComputedStyle(button());

      expect([color, width, height]).toEqual(['rgb(1, 1, 1)', '50px', '50px']);
    });
  });
});
