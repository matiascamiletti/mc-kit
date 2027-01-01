import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCMessageImageComponent } from './image.component';
import { MCMessageChatSide, MCMessageChatType } from '../../entities/message';

describe('MCMessageImageComponent', () => {
  let component: MCMessageImageComponent;
  let fixture: ComponentFixture<MCMessageImageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MCMessageImageComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(MCMessageImageComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('message', {
      id: '1',
      type: MCMessageChatType.IMAGE,
      side: MCMessageChatSide.LEFT,
      content: 'https://example.com/pic.png',
      createdAt: new Date().toISOString()
    });
    fixture.detectChanges();
  });

  const query = <T extends HTMLElement>(selector: string): T => fixture.nativeElement.querySelector(selector);
  const action = (name: string) => query<HTMLButtonElement>(`dialog button[aria-label="${name}"]`);
  const click = (element: HTMLElement) => {
    element.click();
    fixture.detectChanges();
  };
  /** The `close` event of a dialog comes a bit later. */
  const closed = async () => {
    await new Promise(resolve => query('dialog').addEventListener('close', resolve, { once: true }));
    fixture.detectChanges();
  };

  it('should create and render the image, with the preview closed', () => {
    expect(component).toBeTruthy();
    expect(query<HTMLImageElement>('.mc-image img').src).toBe('https://example.com/pic.png');
    expect(query<HTMLDialogElement>('dialog').open).toBeFalse();
  });

  it('should open the image with the focus on the close button, and close it with that button', async () => {
    query('.mc-image').focus();
    click(query('.mc-image'));
    expect(query('dialog').matches(':modal')).toBeTrue();
    expect(query<HTMLImageElement>('dialog img').src).toBe('https://example.com/pic.png');
    expect(document.activeElement).toBe(action('Close'));
    expect(document.body.style.overflow).toBe('hidden');

    click(action('Close'));
    await closed();
    expect(query<HTMLDialogElement>('dialog').open).toBeFalse();
    expect(document.activeElement).toBe(query('.mc-image'));
    expect(document.body.style.overflow).toBe('');
  });

  it('should close with a click outside the image, but not on the image or the toolbar', () => {
    click(query('.mc-image'));
    click(query('dialog img'));
    click(query('.mc-image-toolbar'));
    expect(query<HTMLDialogElement>('dialog').open).toBeTrue();
    click(query('dialog'));
    expect(query<HTMLDialogElement>('dialog').open).toBeFalse();
  });

  it('should rotate and zoom the image, and start again the next time', () => {
    const image = query('dialog img');
    click(query('.mc-image'));
    click(action('Rotate Right'));
    click(action('Zoom In'));
    expect(image.style.rotate).toBe('90deg');
    expect(image.style.scale).toBe('1.1');
    click(action('Rotate Left'));
    click(action('Rotate Left'));
    expect(image.style.rotate).toBe('-90deg');

    click(action('Close'));
    click(query('.mc-image'));
    expect(image.style.rotate).toBe('0deg');
    expect(image.style.scale).toBe('1');
  });

  it('should limit the zoom', () => {
    click(query('.mc-image'));
    for (let i = 0; i < 10; i++) click(action('Zoom In'));
    expect(query('dialog img').style.scale).toBe('1.5');
    expect(action('Zoom In').disabled).toBeTrue();
    for (let i = 0; i < 20; i++) click(action('Zoom Out'));
    expect(query('dialog img').style.scale).toBe('0.5');
    expect(action('Zoom Out').disabled).toBeTrue();
  });

  it('should let the page scroll again if it is destroyed while open', () => {
    click(query('.mc-image'));
    expect(document.body.style.overflow).toBe('hidden');
    fixture.destroy();
    expect(document.body.style.overflow).toBe('');
  });
});
