import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  MCConfirmationService, MCConfirmDialogComponent, MCDialogComponent, MCSelectComponent, MCToastComponent, MCToastService, MCTooltipDirective,
} from '@mckit/core';
import { MCCardRoundedComponent, MCPageTitleComponent } from '../../../../../mckit/layout-axis/src/public-api';
import { CATEGORIES, Note, NoteCategory, NOTES } from './mock-data';

const TITLE_MAX_LENGTH = 80;

@Component({
  selector: 'app-notes-page',
  imports: [
    DatePipe, ReactiveFormsModule, MCCardRoundedComponent, MCPageTitleComponent, MCConfirmDialogComponent, MCDialogComponent, MCSelectComponent,
    MCToastComponent, MCTooltipDirective,
  ],
  templateUrl: './notes-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './notes-page.component.scss',
})
export class NotesPageComponent {
  private readonly confirmationService = inject(MCConfirmationService);
  private readonly toastService = inject(MCToastService);

  protected readonly categories = CATEGORIES;
  protected readonly titleMaxLength = TITLE_MAX_LENGTH;

  private readonly notes = signal(NOTES);
  protected readonly search = signal('');
  /** `null` shows the notes of all the categories. */
  protected readonly category = signal<NoteCategory | null>(null);
  protected readonly isFiltering = computed(() => !!this.search().trim() || this.category() !== null);

  /** The pinned ones go first, and then the last ones that changed. */
  protected readonly visibleNotes = computed(() => {
    const search = normalize(this.search());
    const category = this.category();
    return this.notes()
      .filter((note) => (!category || note.category === category) && normalize(`${note.title} ${note.content}`).includes(search))
      .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || b.updatedAt.getTime() - a.updatedAt.getTime());
  });

  protected readonly isFormOpen = signal(false);
  /** The note in the form, or `null` for a new one. */
  protected readonly editing = signal<Note | null>(null);
  protected readonly form = inject(NonNullableFormBuilder).group({
    title: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(TITLE_MAX_LENGTH)]],
    category: [CATEGORIES[0] as NoteCategory, Validators.required],
    content: [''],
  });

  protected openForm(note: Note | null = null): void {
    this.editing.set(note);
    this.form.reset(note ? { title: note.title, category: note.category, content: note.content } : { category: this.category() ?? CATEGORIES[0] });
    this.isFormOpen.set(true);
  }

  protected save(): void {
    // Enter can send the form again while its window goes away.
    if (!this.isFormOpen()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { title, category, content } = this.form.getRawValue();
    const values = { title: title.trim(), category, content: content.trim(), updatedAt: new Date() };
    const editing = this.editing();
    if (editing) {
      this.update(editing.id, values);
    } else {
      const id = Math.max(0, ...this.notes().map((note) => note.id)) + 1;
      this.notes.update((notes) => [...notes, { id, isPinned: false, ...values }]);
      // The filters could hide the new note.
      this.clearFilters();
    }
    this.isFormOpen.set(false);
    this.toastService.add({ severity: 'success', summary: editing ? 'Nota actualizada' : 'Nota creada', detail: values.title });
  }

  protected togglePin(note: Note): void {
    this.update(note.id, { isPinned: !note.isPinned });
  }

  protected remove(note: Note): void {
    this.confirmationService.confirm({
      header: 'Eliminar nota',
      message: 'La nota se eliminará y no se podrá recuperar. ¿Querés continuar?',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      accept: () => {
        this.notes.update((notes) => notes.filter(({ id }) => id !== note.id));
        this.toastService.add({ severity: 'success', summary: 'Nota eliminada', detail: note.title });
      },
    });
  }

  protected clearFilters(): void {
    this.search.set('');
    this.category.set(null);
  }

  private update(id: number, changes: Partial<Note>): void {
    this.notes.update((notes) => notes.map((note) => note.id === id ? { ...note, ...changes } : note));
  }
}

/** Without accents or capital letters, so "reunion" finds "Reunión". */
function normalize(text: string): string {
  return text.trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}
