import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ContactsPageComponent } from './contacts-page.component';

describe('ContactsPageComponent', () => {
  let fixture: ComponentFixture<ContactsPageComponent>;
  let element: HTMLElement;

  const text = (node: Element | null) => node!.textContent!.replace(/\s+/g, ' ').trim();
  const names = () => [...element.querySelectorAll('.contacts-name')].map(text);
  const letters = () => [...element.querySelectorAll('.contacts-letter')].map(text);
  const detail = () => element.querySelector('.contacts-detail');
  const click = (target: Element | null | undefined) => {
    (target as HTMLElement).click();
    fixture.detectChanges();
  };
  /** The button with that text, also in the dialogs, which are in the body. */
  const button = (label: string) => [...document.querySelectorAll('button')].find((node) => text(node) === label);
  const filter = (label: string) => click([...element.querySelectorAll('.contacts-filters button')].find((node) => text(node) === label));
  const open = (name: string) => click([...element.querySelectorAll('.contacts-item button')].find((node) => text(node).includes(name)));
  const action = (label: string) => click(detail()!.querySelector(`[aria-label="${label}"]`));
  const confirm = (label: string) => click([...document.querySelectorAll('[role="alertdialog"] button')].find((node) => text(node) === label));
  const write = (selector: string, value: string) => {
    const field = document.querySelector<HTMLInputElement>(selector)!;
    field.value = value;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ContactsPageComponent], providers: [provideRouter([])] }).compileComponents();

    fixture = TestBed.createComponent(ContactsPageComponent);
    fixture.detectChanges();
    element = fixture.nativeElement;
  });

  it('should show the contacts by name, under their first letter', () => {
    expect(names()).toEqual([
      'Amy Elsner', 'Anna Fali', 'Asiya Javayant', 'Bernardo Dominic', 'Elwin Sharvill', 'Ioni Bowcher', 'Lucía Núñez', 'Martín Álvarez',
      'Soporte de hosting', 'Xuxue Feng',
    ]);
    expect(letters()).toEqual(['A', 'B', 'E', 'I', 'L', 'M', 'S', 'X']);
    expect(text(element.querySelector('.contacts-count'))).toBe('10 contactos');
    expect(detail()).toBeNull();
  });

  it('should filter the favorites and the groups', () => {
    filter('Favoritos');
    expect(names()).toEqual(['Amy Elsner', 'Elwin Sharvill', 'Lucía Núñez']);

    filter('Proveedores');
    expect(names()).toEqual(['Asiya Javayant', 'Soporte de hosting']);
  });

  it('should search without accents, and the phones in any format', () => {
    write('input[type="search"]', 'LOGISTICA');
    expect(names()).toEqual(['Martín Álvarez']);

    write('input[type="search"]', '1155550107');
    expect(names()).toEqual(['Lucía Núñez']);
    expect(text(element.querySelector('.contacts-count'))).toBe('1 contacto');
  });

  it('should clear the filters when nothing matches', () => {
    filter('Equipo');
    write('input[type="search"]', 'xyz');
    expect(text(element.querySelector('.contacts-empty h2'))).toBe('No encontramos contactos');

    click(button('Limpiar filtros'));
    expect(names().length).toBe(10);
  });

  it('should open a contact, with links to write and call', () => {
    open('Elwin Sharvill');

    expect(text(detail()!.querySelector('h2'))).toBe('Elwin Sharvill');
    expect(text(detail()!.querySelector('.contacts-job'))).toBe('Director de operaciones · Grupo Delta');
    expect(detail()!.querySelector('.contacts-email a')!.getAttribute('href')).toBe('mailto:elwin@example.com');
    expect(detail()!.querySelector('.contacts-phone a')!.getAttribute('href')).toBe('tel:+54341555-0105');

    action('Volver a la lista');
    expect(detail()).toBeNull();
  });

  it('should say what a contact does not have', () => {
    open('Soporte de hosting');

    expect(text(detail()!.querySelector('.contacts-job'))).toBe('Nube Sur');
    expect(text(detail()!.querySelector('.contacts-phone'))).toBe('Sin teléfono');
  });

  it('should add and remove favorites', () => {
    open('Anna Fali');
    action('Favorito');
    filter('Favoritos');
    expect(names()).toContain('Anna Fali');
    expect(detail()).not.toBeNull();

    action('Favorito');
    expect(names()).not.toContain('Anna Fali');
    expect(detail()).toBeNull();
  });

  it('should not save a contact with errors', () => {
    click(button('Nuevo contacto'));
    write('#contact-form-email', 'ana');
    write('#contact-form-phone', 'abc');
    click(button('Guardar'));

    expect(text(document.querySelector('#contact-name-error'))).toBe('Escribí un nombre.');
    expect(text(document.querySelector('#contact-email-error'))).toContain('Escribí un correo válido');
    expect(text(document.querySelector('#contact-phone-error'))).toContain('Escribí un teléfono válido');
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
  });

  it('should create a contact and open it, also when the filters would hide it', () => {
    filter('Favoritos');
    click(button('Nuevo contacto'));
    write('#contact-form-name', '  Álvaro Ruiz ');
    click(button('Guardar'));

    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(names()[0]).toBe('Álvaro Ruiz');
    expect(letters()[0]).toBe('A');
    expect(text(detail()!.querySelector('h2'))).toBe('Álvaro Ruiz');
  });

  it('should edit a contact', () => {
    open('Martín Álvarez');
    action('Editar');
    expect(document.querySelector<HTMLInputElement>('#contact-form-company')!.value).toBe('Logística Sur');

    write('#contact-form-name', 'Tomás Álvarez');
    click(button('Guardar'));
    expect(names()).not.toContain('Martín Álvarez');
    expect(text(detail()!.querySelector('h2'))).toBe('Tomás Álvarez');
    expect(names().length).toBe(10);
  });

  it('should ask before removing a contact', () => {
    open('Xuxue Feng');
    action('Eliminar');
    confirm('Cancelar');
    expect(names()).toContain('Xuxue Feng');

    action('Eliminar');
    confirm('Eliminar');
    expect(names()).not.toContain('Xuxue Feng');
    expect(detail()).toBeNull();
  });
});
