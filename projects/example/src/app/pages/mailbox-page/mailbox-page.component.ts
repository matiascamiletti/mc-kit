import { DatePipe } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, ElementRef, inject, Injector, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  AvatarComponent, MCConfirmationService, MCConfirmDialogComponent, MCDialogComponent, MCToastComponent, MCToastService, MCTooltipDirective,
} from '@mckit/core';
import { MCCardRoundedComponent, MCPageTitleComponent } from '../../../../../mckit/layout-axis/src/public-api';
import { normalize } from '../../utils/normalize';
import { FOLDERS, Mail, MailFolder, MailLocation, MAILS, ME, Person } from './mock-data';

@Component({
  selector: 'app-mailbox-page',
  imports: [
    DatePipe, ReactiveFormsModule, AvatarComponent, MCCardRoundedComponent, MCPageTitleComponent, MCConfirmDialogComponent, MCDialogComponent,
    MCToastComponent, MCTooltipDirective,
  ],
  templateUrl: './mailbox-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './mailbox-page.component.scss',
})
export class MailboxPageComponent {
  private readonly confirmationService = inject(MCConfirmationService);
  private readonly toastService = inject(MCToastService);
  private readonly injector = inject(Injector);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly folders = FOLDERS;

  private readonly mails = signal(MAILS);
  protected readonly folderId = signal<MailFolder>('inbox');
  protected readonly folder = computed(() => FOLDERS.find(({ id }) => id === this.folderId())!);
  protected readonly search = signal('');
  protected readonly unreadCount = computed(() => this.mails().filter((mail) => mail.location === 'inbox' && !mail.isRead).length);

  /** The mails of the folder that match the search, with the last ones first. */
  protected readonly visibleMails = computed(() => {
    const folder = this.folderId();
    const search = normalize(this.search());
    return this.mails()
      .filter((mail) => folder === 'starred' ? mail.isStarred && mail.location !== 'trash' : mail.location === folder)
      .filter(({ from, to, subject, body }) => normalize([from.name, from.email, to.name, to.email, subject, body].join(' ')).includes(search))
      .sort((a, b) => b.date.getTime() - a.date.getTime());
  });

  private readonly selectedId = signal<number | null>(null);
  /** The open mail. It closes when it is no longer in the list. */
  protected readonly selected = computed(() => this.visibleMails().find(({ id }) => id === this.selectedId()) ?? null);

  protected readonly isFormOpen = signal(false);
  protected readonly isReply = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    to: ['', [Validators.required, Validators.email]],
    subject: [''],
    body: [''],
  });

  protected isSent(mail: Mail): boolean {
    return mail.from.email === ME.email;
  }

  /** The other person of the mail: who sent it or, in the sent ones, who received it. */
  protected contact(mail: Mail): Person {
    return this.isSent(mail) ? mail.to : mail.from;
  }

  protected openFolder(folder: MailFolder): void {
    this.folderId.set(folder);
    this.selectedId.set(null);
  }

  protected open(mail: Mail): void {
    this.selectedId.set(mail.id);
    this.update(mail.id, { isRead: true });
    // In small screens the mail takes the place of the list, which has the focus.
    this.afterRender(() => {
      if (!this.find('.mailbox-list')?.offsetParent) this.focus('.mailbox-mail');
    });
  }

  protected close(): void {
    const id = this.selectedId();
    this.selectedId.set(null);
    this.afterRender(() => this.focus(`#mail-${id}`, '.mailbox-list'));
  }

  protected toggleStar(mail: Mail): void {
    this.update(mail.id, { isStarred: !mail.isStarred });
  }

  protected markAsUnread(mail: Mail): void {
    this.update(mail.id, { isRead: false });
    this.close();
  }

  protected archive(mail: Mail): void {
    this.move(mail, 'archive', 'Correo archivado');
  }

  /** Back to where it was at first. */
  protected restore(mail: Mail): void {
    const location = this.isSent(mail) ? 'sent' : 'inbox';
    this.move(mail, location, location === 'sent' ? 'Correo movido a Enviados' : 'Correo movido a Recibidos');
  }

  protected remove(mail: Mail): void {
    if (mail.location !== 'trash') {
      this.move(mail, 'trash', 'Correo movido a la papelera');
      return;
    }

    this.confirmationService.confirm({
      header: 'Eliminar correo',
      message: 'El correo se eliminará y no se podrá recuperar. ¿Querés continuar?',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      accept: () => {
        this.mails.update((mails) => mails.filter(({ id }) => id !== mail.id));
        this.close();
        this.notify('Correo eliminado', mail.subject);
      },
    });
  }

  protected compose(): void {
    this.openForm(false);
  }

  protected reply(mail: Mail): void {
    this.openForm(true, { to: this.contact(mail).email, subject: /^re:/i.test(mail.subject) ? mail.subject : `Re: ${mail.subject}` });
  }

  protected send(): void {
    // Enter can send the form again while its window goes away.
    if (!this.isFormOpen()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { to, subject, body } = this.form.getRawValue();
    const mail: Mail = {
      id: Math.max(0, ...this.mails().map(({ id }) => id)) + 1,
      location: 'sent',
      from: ME,
      to: this.findPerson(to),
      subject: subject.trim() || '(Sin asunto)',
      body: body.trim(),
      date: new Date(),
      isRead: true,
      isStarred: false,
    };
    this.mails.update((mails) => [...mails, mail]);
    this.isFormOpen.set(false);
    this.notify('Correo enviado', `Para ${mail.to.name}`);
  }

  private openForm(isReply: boolean, values: { to?: string; subject?: string } = {}): void {
    this.isReply.set(isReply);
    this.form.reset(values);
    this.isFormOpen.set(true);
  }

  /** With its name and image, when there are mails with that person. */
  private findPerson(email: string): Person {
    const people = this.mails().flatMap(({ from, to }) => [from, to]);
    return people.find((person) => person.email === email.toLowerCase()) ?? { name: email, email };
  }

  private move(mail: Mail, location: MailLocation, message: string): void {
    this.update(mail.id, { location });
    this.close();
    this.notify(message, mail.subject);
  }

  private notify(summary: string, detail: string): void {
    this.toastService.add({ severity: 'success', summary, detail });
  }

  private update(id: number, changes: Partial<Mail>): void {
    this.mails.update((mails) => mails.map((mail) => mail.id === id ? { ...mail, ...changes } : mail));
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
