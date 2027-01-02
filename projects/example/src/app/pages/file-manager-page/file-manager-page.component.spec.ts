import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { formatSize } from '../../utils/format-size';
import { FileManagerPageComponent } from './file-manager-page.component';

describe('FileManagerPageComponent', () => {
  let fixture: ComponentFixture<FileManagerPageComponent>;
  let element: HTMLElement;

  const text = (node: Element | null) => node!.textContent!.replace(/\s+/g, ' ').trim();
  const names = () => [...element.querySelectorAll('.files-name')].map(text);
  const path = () => [...element.querySelectorAll('.files-path li')].map(text);
  const used = () => text(element.querySelector('.files-used'));
  const click = (target: Element | null | undefined) => {
    (target as HTMLElement).click();
    fixture.detectChanges();
  };
  /** The button with that text, also in the dialogs and the menu, which are in the body. */
  const button = (label: string) => [...document.querySelectorAll('button')].find((node) => text(node) === label);
  const openFolder = (name: string) => click([...element.querySelectorAll('.files-tile button')].find((node) => text(node).startsWith(name)));
  const choose = (name: string, action: string) => {
    click(element.querySelector(`[aria-label="Acciones de ${name}"]`));
    click([...document.querySelectorAll('[role="menuitem"]')].find((node) => text(node) === action));
  };
  const confirm = (label: string) => click([...document.querySelectorAll('[role="alertdialog"] button')].find((node) => text(node) === label));
  const write = (selector: string, value: string) => {
    const field = document.querySelector<HTMLInputElement>(selector)!;
    field.value = value;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
  };
  const transfer = (...files: File[]) => {
    const data = new DataTransfer();
    files.forEach((file) => data.items.add(file));
    return data;
  };
  const upload = (...files: File[]) => {
    const input = element.querySelector<HTMLInputElement>('input[type="file"]')!;
    input.files = transfer(...files).files;
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [FileManagerPageComponent], providers: [provideRouter([])] }).compileComponents();

    fixture = TestBed.createComponent(FileManagerPageComponent);
    fixture.detectChanges();
    element = fixture.nativeElement;
  });

  it('should show the folders and the files of the first level, by name', () => {
    expect(names()).toEqual([
      'Clientes', 'Diseño', 'Facturación', 'Videos',
      'Plan anual 2027.pdf', 'Presupuesto 2027.xlsx', 'Respaldo del sitio.zip', 'Reunión de equipo.docx',
    ]);
    expect(text(element.querySelector('.files-count'))).toBe('8 elementos');
    expect(path()).toEqual(['Mis archivos']);
  });

  it('should open the folders and go back with the path', () => {
    openFolder('Clientes');
    openFolder('Café Central');
    expect(path()).toEqual(['Mis archivos', 'Clientes', 'Café Central']);
    expect(names()).toEqual(['Contrato de renovación.pdf', 'Fachada del local.jpg']);

    click(button('Clientes'));
    expect(path()).toEqual(['Mis archivos', 'Clientes']);
    expect(names()).toEqual(['Café Central', 'Grupo Delta', 'Listado de clientes.csv']);
  });

  it('should search in the folder and in the ones inside, without accents', () => {
    write('input[type="search"]', 'RENOVACION');
    expect(names()).toEqual(['Contrato de renovación.pdf']);
    expect(text(element.querySelector('.files-location'))).toBe('Mis archivos / Clientes / Café Central');

    write('input[type="search"]', '');
    openFolder('Diseño');
    write('input[type="search"]', 'renovacion');
    expect(text(element.querySelector('.files-empty h2'))).toBe('No encontramos archivos');

    click(button('Limpiar búsqueda'));
    expect(names().length).toBe(3);
  });

  it('should create a folder, which is empty', () => {
    click(button('Nueva carpeta'));
    write('#file-name', '  Legales ');
    click(button('Crear'));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(names()).toContain('Legales');

    openFolder('Legales');
    expect(text(element.querySelector('.files-empty h2'))).toBe('Esta carpeta está vacía');
  });

  it('should not accept an empty name or one that is already in the folder', () => {
    click(button('Nueva carpeta'));
    click(button('Crear'));
    expect(text(document.querySelector('#file-name-error'))).toBe('Escribí un nombre.');

    write('#file-name', 'clientes');
    expect(text(document.querySelector('#file-name-error'))).toContain('Ya hay un elemento con ese nombre');
    click(button('Crear'));
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
  });

  it('should rename a file, which can keep its name', () => {
    choose('Plan anual 2027.pdf', 'Renombrar');
    expect(document.querySelector<HTMLInputElement>('#file-name')!.value).toBe('Plan anual 2027.pdf');
    click(button('Guardar'));
    expect(names()).toContain('Plan anual 2027.pdf');

    choose('Plan anual 2027.pdf', 'Renombrar');
    write('#file-name', 'Plan.pdf');
    click(button('Guardar'));
    expect(names()).toContain('Plan.pdf');
    expect(names()).not.toContain('Plan anual 2027.pdf');
  });

  it('should ask before removing a folder, and remove what is inside', () => {
    expect(used()).toBe('5.7 GB');
    choose('Videos', 'Eliminar');
    confirm('Cancelar');
    expect(names()).toContain('Videos');

    choose('Videos', 'Eliminar');
    confirm('Eliminar');
    expect(names()).not.toContain('Videos');
    expect(used()).toBe('2 GB');
  });

  it('should upload files to the open folder, with another name when it is taken', () => {
    openFolder('Diseño');
    upload(new File(['abc'], 'Logo de MC Kit.svg'), new File(['abc'], 'Logo de MC Kit.svg'), new File(['abc'], 'LICENSE'));
    expect(names()).toEqual([
      'Fotos del equipo.zip', 'LICENSE', 'Logo de MC Kit (2).svg', 'Logo de MC Kit (3).svg', 'Logo de MC Kit.svg', 'Portada del sitio.png',
    ]);
  });

  it('should not upload files without enough space', () => {
    const file = new File([''], 'Enorme.zip');
    Object.defineProperty(file, 'size', { value: 5 * 1024 ** 3 });
    const input = element.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(names()).not.toContain('Enorme.zip');
    expect(used()).toBe('5.7 GB');
  });

  it('should upload the files that are dropped on the folder', () => {
    const folder = element.querySelector('.files-folder')!;
    const dataTransfer = transfer(new File(['abc'], 'Notas.txt'));
    folder.dispatchEvent(new DragEvent('dragover', { dataTransfer, cancelable: true }));
    fixture.detectChanges();
    expect(text(element.querySelector('.files-drop'))).toContain('Mis archivos');

    folder.dispatchEvent(new DragEvent('drop', { dataTransfer, cancelable: true }));
    fixture.detectChanges();
    expect(element.querySelector('.files-drop')).toBeNull();
    expect(names()).toContain('Notas.txt');
  });

  it('should show the sizes in the largest unit that fits', () => {
    expect([0, 1023, 1536, 1024 ** 2 - 1, 2.4 * 1024 ** 3].map(formatSize)).toEqual(['0 B', '1023 B', '1.5 KB', '1 MB', '2.4 GB']);
  });
});
