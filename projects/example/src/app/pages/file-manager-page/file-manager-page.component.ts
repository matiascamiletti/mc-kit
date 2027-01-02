import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, ElementRef, inject, Injector, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import {
  MCConfirmationService, MCConfirmDialogComponent, MCDialogComponent, MCDropdownMenuComponent, MCDropdownMenuItem, MCToastComponent, MCToastService,
  MCTooltipDirective,
} from '@mckit/core';
import { MCCardRoundedComponent, MCPageTitleComponent } from '../../../../../mckit/layout-axis/src/public-api';
import { formatSize } from '../../utils/format-size';
import { normalize } from '../../utils/normalize';
import { FILE_KINDS, FileItem, FileKind, FILES, OTHER_KIND, STORAGE_LIMIT } from './mock-data';

const ROOT_NAME = 'Mis archivos';
const NAME_MAX_LENGTH = 80;

@Component({
  selector: 'app-file-manager-page',
  imports: [
    DatePipe, NgTemplateOutlet, ReactiveFormsModule, MCCardRoundedComponent, MCPageTitleComponent, MCConfirmDialogComponent, MCDialogComponent,
    MCDropdownMenuComponent, MCToastComponent, MCTooltipDirective,
  ],
  templateUrl: './file-manager-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './file-manager-page.component.scss',
})
export class FileManagerPageComponent {
  private readonly confirmationService = inject(MCConfirmationService);
  private readonly toastService = inject(MCToastService);
  private readonly injector = inject(Injector);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly formatSize = formatSize;
  protected readonly nameMaxLength = NAME_MAX_LENGTH;
  protected readonly storageLimit = STORAGE_LIMIT;

  private readonly items = signal(FILES);
  /** The open folder, or `null` for the first level. */
  private readonly folderId = signal<number | null>(null);
  /** From the first level to the open folder. */
  protected readonly path = computed(() => this.pathTo(this.folderId()));
  protected readonly folderName = computed(() => this.path().at(-1)!.name);

  protected readonly search = signal('');
  protected readonly isSearching = computed(() => !!this.search().trim());
  /** What is in the open folder or, with a search, what matches in it and in the folders inside. */
  private readonly visibleItems = computed(() => {
    const folderId = this.folderId();
    const found = this.isSearching()
      ? this.inside(folderId).filter(({ name }) => normalize(name).includes(normalize(this.search())))
      : this.childrenOf(folderId);
    return found.sort((a, b) => a.name.localeCompare(b.name, 'es', { numeric: true }));
  });
  protected readonly visibleFolders = computed(() => this.visibleItems().filter(({ isFolder }) => isFolder));
  protected readonly visibleFiles = computed(() => this.visibleItems().filter(({ isFolder }) => !isFolder));
  protected readonly visibleCount = computed(() => this.countText(this.visibleItems().length));

  protected readonly usedSpace = computed(() => this.items().reduce((total, { size }) => total + size, 0));
  protected readonly usedPercent = computed(() => Math.round(this.usedSpace() / STORAGE_LIMIT * 100));
  protected readonly usage = computed(() => FILE_KINDS.map((kind) => {
    const files = this.items().filter((item) => !item.isFolder && this.kindOf(item) === kind);
    return { ...kind, count: files.length, size: files.reduce((total, { size }) => total + size, 0) };
  }));

  /** While the user drags files over the folder. */
  protected readonly isDragging = signal(false);

  /** The item of the open menu. */
  private readonly menuItem = signal<FileItem | null>(null);
  protected readonly menuOptions = computed<MCDropdownMenuItem[]>(() => {
    const item = this.menuItem();
    if (!item) return [];
    return [
      { label: 'Abrir', icon: 'pi pi-folder-open', visible: item.isFolder, command: () => this.openFolder(item.id) },
      { label: 'Renombrar', icon: 'pi pi-pencil', command: () => this.openForm(item) },
      { label: 'Eliminar', icon: 'pi pi-trash', command: () => this.remove(item) },
    ];
  });

  protected readonly isFormOpen = signal(false);
  /** The item to rename, or `null` for a new folder. */
  protected readonly editing = signal<FileItem | null>(null);
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [
      Validators.required, Validators.pattern(/\S/), Validators.maxLength(NAME_MAX_LENGTH), (control: AbstractControl<string>) => this.validateUnique(control),
    ]],
  });

  protected openFolder(id: number | null): void {
    this.folderId.set(id);
    this.search.set('');
    this.focusFolder();
  }

  protected openMenu(event: Event, item: FileItem, menu: MCDropdownMenuComponent): void {
    this.menuItem.set(item);
    menu.toggle(event);
  }

  protected openForm(item: FileItem | null = null): void {
    this.editing.set(item);
    this.form.reset({ name: item?.name ?? '' });
    this.isFormOpen.set(true);
  }

  protected save(): void {
    // Enter can send the form again while its window goes away.
    if (!this.isFormOpen()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const name = this.form.getRawValue().name.trim();
    const editing = this.editing();
    if (editing) {
      this.items.update((items) => items.map((item) => item.id === editing.id ? { ...item, name } : item));
    } else {
      this.add({ name, isFolder: true, size: 0 });
    }
    this.isFormOpen.set(false);
    this.notify(editing ? 'Nombre actualizado' : 'Carpeta creada', name);
  }

  protected remove(item: FileItem): void {
    this.confirmationService.confirm({
      header: item.isFolder ? 'Eliminar carpeta' : 'Eliminar archivo',
      message: item.isFolder
        ? `La carpeta "${item.name}" y todo su contenido se eliminarán y no se podrán recuperar. ¿Querés continuar?`
        : `El archivo "${item.name}" se eliminará y no se podrá recuperar. ¿Querés continuar?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      accept: () => {
        const removed = new Set([item, ...this.inside(item.id)].map(({ id }) => id));
        this.items.update((items) => items.filter(({ id }) => !removed.has(id)));
        this.focusFolder();
        this.notify(item.isFolder ? 'Carpeta eliminada' : 'Archivo eliminado', item.name);
      },
    });
  }

  protected selectFiles(input: HTMLInputElement): void {
    this.upload([...input.files ?? []]);
    // So the same file can be chosen again.
    input.value = '';
  }

  protected dragOver(event: DragEvent): void {
    if (!event.dataTransfer?.types.includes('Files')) return;
    // Without this, the browser would open the file.
    event.preventDefault();
    this.isDragging.set(true);
  }

  protected dragLeave(event: DragEvent): void {
    // It is also called when going over the elements inside.
    if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) this.isDragging.set(false);
  }

  protected drop(event: DragEvent): void {
    if (!event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
    this.isDragging.set(false);
    // The folders also come as files, but without what is inside.
    const files = [...event.dataTransfer.items]
      .filter((item) => !item.webkitGetAsEntry()?.isDirectory)
      .map((item) => item.getAsFile())
      .filter((file) => file !== null);
    this.upload(files);
  }

  protected kindOf({ name }: FileItem): FileKind {
    const extension = name.split('.').pop()!.toLowerCase();
    return FILE_KINDS.find(({ extensions }) => extensions.includes(extension)) ?? OTHER_KIND;
  }

  protected contentText(folder: FileItem): string {
    return this.countText(this.childrenOf(folder.id).length);
  }

  /** The folders where the item is, for the results of a search. */
  protected locationOf(item: FileItem): string {
    return this.pathTo(item.parentId).map(({ name }) => name).join(' / ');
  }

  /** The files are not sent anywhere: only their name and size are added to the list. */
  private upload(files: File[]): void {
    if (!files.length) return;
    if (this.usedSpace() + files.reduce((total, { size }) => total + size, 0) > STORAGE_LIMIT) {
      this.toastService.add({ severity: 'error', summary: 'No hay espacio suficiente', detail: 'Eliminá archivos y volvé a intentarlo.' });
      return;
    }

    files.forEach(({ name, size }) => this.add({ name: this.freeName(name), isFolder: false, size }));
    this.notify(files.length === 1 ? 'Archivo subido' : 'Archivos subidos', files.length === 1 ? files[0].name : `${files.length} archivos en ${this.folderName()}`);
  }

  /** Adds it to the open folder. */
  private add(values: Pick<FileItem, 'name' | 'isFolder' | 'size'>): void {
    const id = Math.max(0, ...this.items().map((item) => item.id)) + 1;
    this.items.update((items) => [...items, { id, parentId: this.folderId(), updatedAt: new Date(), ...values }]);
    // The search could hide it.
    this.search.set('');
  }

  private childrenOf(folderId: number | null): FileItem[] {
    return this.items().filter(({ parentId }) => parentId === folderId);
  }

  /** What is in the folder and in all the ones inside. */
  private inside(folderId: number | null): FileItem[] {
    return this.childrenOf(folderId).flatMap((item) => item.isFolder ? [item, ...this.inside(item.id)] : [item]);
  }

  private pathTo(folderId: number | null): { id: number | null; name: string }[] {
    const folder = this.items().find(({ id }) => id === folderId);
    return folder ? [...this.pathTo(folder.parentId), folder] : [{ id: null, name: ROOT_NAME }];
  }

  private isNameTaken(name: string, folderId: number | null, except?: FileItem | null): boolean {
    return this.childrenOf(folderId).some((item) => item.id !== except?.id && item.name.toLowerCase() === name.toLowerCase());
  }

  private validateUnique({ value }: AbstractControl<string>): ValidationErrors | null {
    const editing = this.editing();
    return this.isNameTaken(value.trim(), editing ? editing.parentId : this.folderId(), editing) ? { unique: true } : null;
  }

  /** The same name or, when it is taken, with a number: "Foto (2).png". */
  private freeName(name: string): string {
    const dot = name.lastIndexOf('.');
    const [base, extension] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
    let free = name;
    for (let copy = 2; this.isNameTaken(free, this.folderId()); copy++) free = `${base} (${copy})${extension}`;
    return free;
  }

  private countText(count: number): string {
    return `${count} ${count === 1 ? 'elemento' : 'elementos'}`;
  }

  private notify(summary: string, detail: string): void {
    this.toastService.add({ severity: 'success', summary, detail });
  }

  /** What had the focus is no longer there. */
  private focusFolder(): void {
    afterNextRender(() => this.element.querySelector<HTMLElement>('.files-folder')?.focus(), { injector: this.injector });
  }
}
