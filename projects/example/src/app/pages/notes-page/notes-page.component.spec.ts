import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NotesPageComponent } from './notes-page.component';

describe('NotesPageComponent', () => {
  let fixture: ComponentFixture<NotesPageComponent>;
  let element: HTMLElement;

  const text = (node: Element | null) => node!.textContent!.replace(/\s+/g, ' ').trim();
  const titles = () => [...element.querySelectorAll('.note h2')].map(text);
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
  const dialog = () => document.querySelector('[role="dialog"]');

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [NotesPageComponent] }).compileComponents();

    fixture = TestBed.createComponent(NotesPageComponent);
    fixture.detectChanges();
    element = fixture.nativeElement;
  });

  it('should show the pinned notes first, and then the last ones that changed', () => {
    expect(titles().length).toBe(6);
    expect(titles().slice(0, 2)).toEqual(['Prioridades de enero', 'Reunión con Logística Sur']);

    click(element.querySelector('[aria-label="Fijar Plantillas de propuestas"]'));
    expect(titles().slice(0, 2)).toEqual(['Prioridades de enero', 'Plantillas de propuestas']);
    expect(element.querySelector('[aria-label="Fijar Plantillas de propuestas"]')!.getAttribute('aria-pressed')).toBe('true');
  });

  it('should filter by category and by text, without accents', () => {
    click(button('Reuniones'));
    expect(titles()).toEqual(['Reunión con Logística Sur', 'Revisión trimestral']);

    write('input[type="search"]', 'REUNION');
    expect(titles()).toEqual(['Reunión con Logística Sur']);
    expect(text(element.querySelector('.notes-count'))).toBe('1 nota');
  });

  it('should clear the filters when there are no results', () => {
    write('input[type="search"]', 'nada');
    expect(text(element.querySelector('.notes-empty h2'))).toBe('No encontramos notas');

    click(button('Limpiar filtros'));
    expect(titles().length).toBe(6);
    expect(element.querySelector<HTMLInputElement>('input[type="search"]')!.value).toBe('');
  });

  it('should create a note, and show it although there were filters', () => {
    click(button('Ideas'));
    click(button('Nueva nota'));
    write('#note-title', '  Nota de prueba ');
    write('#note-content', 'Contenido');
    click(button('Guardar'));

    expect(dialog()).toBeNull();
    expect(titles().length).toBe(7);
    expect(titles()[1]).toBe('Nota de prueba');
    expect(text(element.querySelectorAll('.note')[1])).toContain('Ideas');
  });

  it('should not save a note without a title', () => {
    click(button('Nueva nota'));
    write('#note-title', '   ');
    click(button('Guardar'));

    expect(dialog()).not.toBeNull();
    expect(text(document.querySelector('#note-title-error'))).toBe('Escribí un título.');
    expect(document.querySelector('#note-title')!.getAttribute('aria-invalid')).toBe('true');
    expect(titles().length).toBe(6);

    click(button('Cancelar'));
    click(button('Nueva nota'));
    expect(document.querySelector('#note-title-error')).toBeNull();
  });

  it('should edit a note', () => {
    click(element.querySelector('[aria-label="Editar Libros pendientes"]'));
    expect(document.querySelector<HTMLInputElement>('#note-title')!.value).toBe('Libros pendientes');

    write('#note-title', 'Libros leídos');
    click(button('Guardar'));
    expect(titles().length).toBe(6);
    expect(titles()[1]).toBe('Libros leídos');
  });

  it('should ask before removing a note', () => {
    const remove = () => click(element.querySelector('[aria-label="Eliminar Libros pendientes"]'));

    remove();
    click([...document.querySelectorAll('[role="alertdialog"] button')].find((node) => text(node) === 'Cancelar'));
    expect(titles()).toContain('Libros pendientes');

    remove();
    click(button('Eliminar'));
    expect(titles().length).toBe(5);
    expect(titles()).not.toContain('Libros pendientes');
  });
});
