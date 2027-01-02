import { afterNextRender, ChangeDetectionStrategy, Component, computed, ElementRef, inject, Injector, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  AvatarComponent, MCConfirmationService, MCConfirmDialogComponent, MCDialogComponent, MCSelectComponent, MCToastComponent, MCToastService, MCTooltipDirective,
} from '@mckit/core';
import { MCCardRoundedComponent, MCPageTitleComponent } from '../../../../../mckit/layout-axis/src/public-api';
import { normalize } from '../../utils/normalize';
import { Contact, CONTACT_GROUPS, ContactGroup, CONTACTS } from './mock-data';

const NAME_MAX_LENGTH = 80;

type ContactFilter = ContactGroup | 'all' | 'favorites';

@Component({
  selector: 'app-contacts-page',
  imports: [
    ReactiveFormsModule, AvatarComponent, MCCardRoundedComponent, MCPageTitleComponent, MCConfirmDialogComponent, MCDialogComponent, MCSelectComponent,
    MCToastComponent, MCTooltipDirective,
  ],
  templateUrl: './contacts-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './contacts-page.component.scss',
})
export class ContactsPageComponent {
  private readonly confirmationService = inject(MCConfirmationService);
  private readonly toastService = inject(MCToastService);
  private readonly injector = inject(Injector);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly groups = CONTACT_GROUPS;
  protected readonly nameMaxLength = NAME_MAX_LENGTH;
  protected readonly filters: readonly { id: ContactFilter; label: string }[] = [
    { id: 'all', label: 'Todos' },
    { id: 'favorites', label: 'Favoritos' },
    ...CONTACT_GROUPS.map((group) => ({ id: group, label: group })),
  ];

  private readonly contacts = signal(CONTACTS);
  protected readonly search = signal('');
  protected readonly filter = signal<ContactFilter>('all');
  protected readonly isFiltering = computed(() => !!this.search().trim() || this.filter() !== 'all');

  /** The contacts that match the filters, by name. */
  protected readonly visibleContacts = computed(() => {
    const search = normalize(this.search());
    const filter = this.filter();
    return this.contacts()
      .filter(({ group, isFavorite }) => filter === 'all' || (filter === 'favorites' ? isFavorite : group === filter))
      // The phone is also there without symbols, so it can be found in any format.
      .filter(({ name, company, position, email, phone }) => normalize([name, company, position, email, phone, phone.replace(/\D/g, '')].join(' ')).includes(search))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  });

  /** The visible contacts under the first letter of their name, or "#" when it is not a letter. */
  protected readonly sections = computed(() => {
    const sections = new Map<string, Contact[]>();
    for (const contact of this.visibleContacts()) {
      const first = normalize(contact.name).charAt(0).toUpperCase();
      const letter = /[A-Z]/.test(first) ? first : '#';
      sections.set(letter, [...sections.get(letter) ?? [], contact]);
    }
    return [...sections].map(([letter, contacts]) => ({ letter, contacts }));
  });

  private readonly selectedId = signal<number | null>(null);
  /** The open contact. It closes when it is no longer in the list. */
  protected readonly selected = computed(() => this.visibleContacts().find(({ id }) => id === this.selectedId()) ?? null);

  protected readonly isFormOpen = signal(false);
  /** The contact in the form, or `null` for a new one. */
  protected readonly editing = signal<Contact | null>(null);
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(NAME_MAX_LENGTH)]],
    group: [CONTACT_GROUPS[0] as ContactGroup, Validators.required],
    company: [''],
    position: [''],
    email: ['', Validators.email],
    phone: ['', Validators.pattern(/^\s*\+?[\d\s().-]*\d[\d\s().-]*$/)],
    notes: [''],
  });

  protected initials(name: string): string {
    const words = name.trim().split(/\s+/);
    return [words[0], ...words.slice(1).slice(-1)].map((word) => [...word][0]).join('').toUpperCase();
  }

  /** What the contact does and where, with what there is of both. */
  protected job({ position, company }: Contact): string {
    return [position, company].filter((text) => !!text).join(' · ');
  }

  protected open(contact: Contact): void {
    this.selectedId.set(contact.id);
    // In small screens the contact takes the place of the list, which has the focus.
    this.afterRender(() => {
      if (!this.find('.contacts-list')?.offsetParent) this.focus('.contacts-detail');
    });
  }

  protected close(): void {
    const id = this.selectedId();
    this.selectedId.set(null);
    this.afterRender(() => this.focus(`#contact-${id}`, '.contacts-list'));
  }

  protected toggleFavorite(contact: Contact): void {
    this.update(contact.id, { isFavorite: !contact.isFavorite });
    // It is no longer one of the favorites of the list.
    if (!this.selected()) this.close();
  }

  protected openForm(contact: Contact | null = null): void {
    const filter = this.filter();
    this.editing.set(contact);
    this.form.reset(contact ?? { group: filter === 'all' || filter === 'favorites' ? CONTACT_GROUPS[0] : filter });
    this.isFormOpen.set(true);
  }

  protected save(): void {
    // Enter can send the form again while its window goes away.
    if (!this.isFormOpen()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { name, group, company, position, email, phone, notes } = this.form.getRawValue();
    const values = {
      name: name.trim(), group, company: company.trim(), position: position.trim(), email: email.trim(), phone: phone.trim(), notes: notes.trim(),
    };
    const editing = this.editing();
    const id = editing?.id ?? Math.max(0, ...this.contacts().map((contact) => contact.id)) + 1;
    if (editing) {
      this.update(id, values);
    } else {
      this.contacts.update((contacts) => [...contacts, { id, isFavorite: false, ...values }]);
    }
    this.selectedId.set(id);
    // The filters could hide it.
    if (!this.selected()) this.clearFilters();
    this.isFormOpen.set(false);
    this.notify(editing ? 'Contacto actualizado' : 'Contacto creado', values.name);
  }

  protected remove(contact: Contact): void {
    this.confirmationService.confirm({
      header: 'Eliminar contacto',
      message: `"${contact.name}" se eliminará de tus contactos y no se podrá recuperar. ¿Querés continuar?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      accept: () => {
        this.contacts.update((contacts) => contacts.filter(({ id }) => id !== contact.id));
        this.close();
        this.notify('Contacto eliminado', contact.name);
      },
    });
  }

  protected clearFilters(): void {
    this.search.set('');
    this.filter.set('all');
  }

  private update(id: number, changes: Partial<Contact>): void {
    this.contacts.update((contacts) => contacts.map((contact) => contact.id === id ? { ...contact, ...changes } : contact));
  }

  private notify(summary: string, detail: string): void {
    this.toastService.add({ severity: 'success', summary, detail });
  }

  private afterRender(callback: () => void): void {
    afterNextRender(callback, { injector: this.injector });
  }

  private find(selector: string): HTMLElement | null {
    return this.element.querySelector<HTMLElement>(selector);
  }

  /** Moves the focus to the first one that exists. */
  private focus(...selectors: string[]): void {
    selectors.map((selector) => this.find(selector)).find((node) => !!node)?.focus();
  }
}
