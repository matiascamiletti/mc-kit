import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Socket } from 'ngx-socket-io';
import { NEVER } from 'rxjs';

import { ConversationPage } from './conversation-page.component';

describe('ConversationPage', () => {
  let component: ConversationPage;
  let fixture: ComponentFixture<ConversationPage>;

  beforeEach(async () => {
    // A fake socket: the tests must not connect to the real server.
    const socket = jasmine.createSpyObj<Socket>(
      'Socket',
      { connect: undefined, fromEvent: NEVER },
      { ioSocket: {} as Socket['ioSocket'] }
    );

    await TestBed.configureTestingModule({
      imports: [ConversationPage],
      providers: [{ provide: Socket, useValue: socket }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ConversationPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
