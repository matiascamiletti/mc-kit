import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCUserHeaderChatComponent } from './user-header.component';

describe('MCUserHeaderChatComponent', () => {
  let component: MCUserHeaderChatComponent;
  let fixture: ComponentFixture<MCUserHeaderChatComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MCUserHeaderChatComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(MCUserHeaderChatComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('user', {
      id: '1',
      firstname: 'Alice',
      lastname: 'Walker',
      online: true
    });
    fixture.detectChanges();
  });

  it('should create and compute user initials', () => {
    expect(component).toBeTruthy();
    expect(component.getInitials()).toBe('AW');

    fixture.componentRef.setInput('user', {});
    fixture.detectChanges();
    expect(component.getInitials()).toBe('A1');
  });

  it('should show the photo of the user and, when there is none, the initials', () => {
    const avatar: HTMLElement = fixture.nativeElement.querySelector('mc-avatar');
    expect(avatar.textContent!.trim()).toBe('AW');
    expect(avatar.querySelector('img')).toBeNull();

    fixture.componentRef.setInput('user', { firstname: 'Alice', lastname: 'Walker', photo: 'data:,photo' });
    fixture.detectChanges();
    expect(avatar.textContent!.trim()).toBe('');
    expect(avatar.querySelector('img')!.getAttribute('src')).toBe('data:,photo');
    expect(avatar.querySelector('img')!.getAttribute('alt')).toBe('AW');
  });

  it('should show a large round avatar, separated from the name', () => {
    const avatar: HTMLElement = fixture.nativeElement.querySelector('mc-avatar');
    const { width, borderRadius } = getComputedStyle(avatar.firstElementChild!);
    expect([width, borderRadius]).toEqual(['42px', '50%']);
    expect(avatar).toHaveClass('mr-3');
  });
});
