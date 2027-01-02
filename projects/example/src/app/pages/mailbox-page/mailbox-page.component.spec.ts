import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MailboxPageComponent } from './mailbox-page.component';

describe('MailboxPageComponent', () => {
  let fixture: ComponentFixture<MailboxPageComponent>;
  let element: HTMLElement;

  const text = (node: Element | null) => node!.textContent!.replace(/\s+/g, ' ').trim();
  const subjects = () => [...element.querySelectorAll('.mailbox-subject')].map(text);
  const click = (target: Element | null | undefined) => {
    (target as HTMLElement).click();
    fixture.detectChanges();
  };
  /** The button with that text, also in the dialogs, which are in the body. */
  const button = (label: string) => [...document.querySelectorAll('button')].find((node) => text(node) === label);
  const write = (selector: string, value: string) => {
    const field = document.querySelector<HTMLInputElement>(selector)!;
    field.value = value;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
  };
  const openFolder = (label: string) => click([...element.querySelectorAll('.mailbox-folders button')].find((node) => text(node).startsWith(label)));
  const openMail = (subject: string) => click([...element.querySelectorAll('.mailbox-item button')].find((node) => text(node).includes(subject)));
  const action = (label: string) => click(element.querySelector(`.mailbox-mail [aria-label="${label}"]`));
  const mail = () => element.querySelector('.mailbox-mail');

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [MailboxPageComponent] }).compileComponents();

    fixture = TestBed.createComponent(MailboxPageComponent);
    fixture.detectChanges();
    element = fixture.nativeElement;
  });

  it('should show the inbox, with the last mails first', () => {
    expect(subjects().length).toBe(5);
    expect(subjects()[0]).toBe('Renovación anual de Café Central');
    expect(text(element.querySelector('.mailbox-unread'))).toBe('2 sin leer');
    expect(mail()).toBeNull();
  });

  it('should mark a mail as read when opening it, and as unread again', () => {
    openMail('Propuesta para Grupo Delta');
    expect(text(mail()!.querySelector('h2'))).toBe('Propuesta para Grupo Delta');
    expect(text(element.querySelector('.mailbox-unread'))).toBe('1 sin leer');

    action('Marcar como no leído');
    expect(mail()).toBeNull();
    expect(text(element.querySelector('.mailbox-unread'))).toBe('2 sin leer');
  });

  it('should search in the folder, without accents', () => {
    write('input[type="search"]', 'RENOVACION');
    expect(subjects()).toEqual(['Renovación anual de Café Central']);

    openFolder('Enviados');
    expect(text(element.querySelector('.mailbox-empty h2'))).toBe('No encontramos correos');

    click(button('Limpiar búsqueda'));
    expect(subjects()).toEqual(['Migración de Farmacias Vida']);
  });

  it('should show the starred mails of all the folders, except the trash', () => {
    openFolder('Archivados');
    click(element.querySelector('[aria-label="Destacar Informe de la migración"]'));
    openFolder('Papelera');
    click(element.querySelector('[aria-label="Destacar Recordatorio de pago de noviembre"]'));

    openFolder('Destacados');
    expect(subjects()).toEqual(['Renovación anual de Café Central', 'Licencias de Estudio Norte', 'Informe de la migración']);
  });

  it('should archive a mail and move it back to the inbox', () => {
    openMail('Tu factura de diciembre');
    action('Archivar');
    expect(mail()).toBeNull();
    expect(subjects()).not.toContain('Tu factura de diciembre');

    openFolder('Archivados');
    openMail('Tu factura de diciembre');
    action('Mover a Recibidos');
    openFolder('Recibidos');
    expect(subjects()).toContain('Tu factura de diciembre');
  });

  it('should move a sent mail to the trash and back to the sent ones', () => {
    openFolder('Enviados');
    openMail('Migración de Farmacias Vida');
    action('Eliminar');
    openFolder('Papelera');
    openMail('Migración de Farmacias Vida');
    action('Mover a Enviados');
    openFolder('Enviados');
    expect(subjects()).toEqual(['Migración de Farmacias Vida']);
  });

  it('should ask before removing a mail of the trash', () => {
    openFolder('Papelera');
    openMail('Recordatorio de pago de noviembre');
    action('Eliminar definitivamente');
    click([...document.querySelectorAll('[role="alertdialog"] button')].find((node) => text(node) === 'Cancelar'));
    expect(subjects().length).toBe(1);

    action('Eliminar definitivamente');
    click(button('Eliminar'));
    expect(subjects().length).toBe(0);
    expect(text(element.querySelector('.mailbox-empty h2'))).toBe('No hay correos');
  });

  it('should not send a mail without a valid recipient', () => {
    click(button('Redactar'));
    click(button('Enviar'));
    expect(text(document.querySelector('#mail-to-error'))).toBe('Escribí un destinatario.');

    write('#mail-to', 'amy');
    expect(text(document.querySelector('#mail-to-error'))).toContain('Escribí un correo válido');
    click(button('Enviar'));
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
  });

  it('should send a mail', () => {
    click(button('Redactar'));
    write('#mail-to', 'nueva@example.com');
    write('#mail-body', 'Hola');
    click(button('Enviar'));
    expect(document.querySelector('[role="dialog"]')).toBeNull();

    openFolder('Enviados');
    expect(subjects()).toEqual(['(Sin asunto)', 'Migración de Farmacias Vida']);
    expect(text(element.querySelector('.mailbox-item'))).toContain('Para: nueva@example.com');
  });

  it('should reply to who sent the mail', () => {
    openMail('Reunión con Logística Sur');
    click(button('Responder'));
    expect(document.querySelector<HTMLInputElement>('#mail-to')!.value).toBe('xuxue@example.com');
    expect(document.querySelector<HTMLInputElement>('#mail-new-subject')!.value).toBe('Re: Reunión con Logística Sur');

    click(button('Enviar'));
    openFolder('Enviados');
    expect(text(element.querySelector('.mailbox-item'))).toContain('Para: Xuxue Feng');
  });
});
