import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCConfirmationService } from '../../services/mc-confirmation.service';
import { MCConfirmDialogComponent } from './confirm-dialog.component';

@Component({
  imports: [MCConfirmDialogComponent],
  providers: [MCConfirmationService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<button type="button" class="opener">Delete</button><mc-confirm-dialog />',
  // It is measured without waiting for it to open.
  styles: '::ng-deep .mc-dialog, ::ng-deep .mc-dialog-mask { animation: none !important; }',
})
class TestPageComponent {
  readonly confirmationService = inject(MCConfirmationService);
}

describe('MCConfirmDialogComponent', () => {
  let fixture: ComponentFixture<TestPageComponent>;
  let service: MCConfirmationService;
  let answers: string[];

  const panel = () => document.querySelector<HTMLElement>('body > .mc-dialog-mask > [role="alertdialog"]')!;
  const button = (name: string) =>
    Array.from(panel().querySelectorAll('button')).find(({ ariaLabel, textContent }) => (ariaLabel ?? textContent) === name)!;
  const message = () => panel().querySelector<HTMLElement>('.mc-confirm-dialog-message')!;
  const ask = (confirmation = {}) => {
    service.confirm({
      header: 'Delete', message: 'Are you sure?', icon: 'pi pi-trash',
      accept: () => answers.push('accept'), reject: () => answers.push('reject'), ...confirmation,
    });
    fixture.detectChanges();
  };
  const click = (name: string) => {
    button(name).click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    answers = [];
    fixture = TestBed.createComponent(TestPageComponent);
    fixture.autoDetectChanges();
    service = fixture.componentInstance.confirmationService;
  });

  afterEach(() => {
    fixture.destroy();
    document.body.removeAttribute('style');
  });

  it('should only be there while it asks', () => {
    expect(panel()).toBeNull();
    ask();
    expect(panel()).not.toBeNull();
    click('Yes');
    expect(panel()).toBeNull();
  });

  it('should tell its question to screen readers', () => {
    ask();
    expect(document.getElementById(panel().getAttribute('aria-labelledby')!)!.textContent).toBe('Delete');
    expect(document.getElementById(panel().getAttribute('aria-describedby')!)!.textContent).toBe('Are you sure?');
    expect(panel().querySelector('.pi-trash')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('should have a name when the question has no title, and no icon when it has none', () => {
    ask({ header: undefined, icon: undefined });
    expect(panel().getAttribute('aria-label')).toBe('Confirmation');
    expect(panel().querySelector('.mc-confirm-dialog-icon')).toBeNull();
  });

  it('should answer once, with the button that the user clicks', () => {
    ask();
    const yes = button('Yes');
    yes.click();
    yes.click();
    fixture.detectChanges();
    expect(answers).toEqual(['accept']);

    ask();
    click('No');
    expect(answers).toEqual(['accept', 'reject']);
  });

  it('should be a no when the user closes it', () => {
    ask();
    click('Close');
    expect(answers).toEqual(['reject']);

    ask();
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(panel()).toBeNull();
    expect(answers).toEqual(['reject', 'reject']);
  });

  it('should stay open with a click outside', () => {
    ask();
    panel().parentElement!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(panel()).not.toBeNull();
    expect(answers).toEqual([]);
  });

  it('should work without anything to call', () => {
    ask({ accept: undefined, reject: undefined });
    expect(() => click('No')).not.toThrow();
    expect(panel()).toBeNull();
  });

  it('should give the focus to the button that accepts, and then back to where it was', () => {
    const opener = fixture.nativeElement.querySelector('.opener');
    opener.focus();
    ask({ message: 'Read <a href="#terms">the terms</a>' });
    expect(document.activeElement).toBe(button('Yes'));
    click('Yes');
    expect(document.activeElement).toBe(opener);
  });

  it('should let an answer ask something else', () => {
    ask({ accept: () => ask({ message: 'Really?' }) });
    click('Yes');
    expect(message().textContent).toBe('Really?');
    click('Yes');
    expect(panel()).toBeNull();
    expect(answers).toEqual(['accept']);
  });

  it('should show other texts in its buttons, only for that question', () => {
    ask({ acceptLabel: 'Sí, borrar', rejectLabel: 'Cancelar' });
    click('Cancelar');
    ask();
    expect(button('Yes')).toBeDefined();
    expect(button('No')).toBeDefined();
  });

  it('should show the HTML of the message, without what is dangerous', () => {
    spyOn(console, 'warn');
    ask({ message: 'Delete <b>Ana</b>?<img src="data:," onerror="alert(1)">' });
    expect(message().querySelector('b')!.textContent).toBe('Ana');
    expect(message().querySelector('img')!.hasAttribute('onerror')).toBeFalse();
  });

  it('should not show the questions of another service', () => {
    spyOn(console, 'warn');
    TestBed.inject(MCConfirmationService).confirm({ message: 'Other' });
    fixture.detectChanges();
    expect(panel()).toBeNull();
  });

  it('should have the look of the theme of the application', () => {
    ask();
    const icon = panel().querySelector('.mc-confirm-dialog-icon')!;
    expect(getComputedStyle(icon).fontSize).toBe('24px');
    expect(getComputedStyle(button('Yes')).backgroundColor).toBe('rgb(16, 185, 129)');
    expect(getComputedStyle(button('No')).backgroundColor).toBe('rgba(0, 0, 0, 0)');

    panel().style.setProperty('--p-confirmdialog-icon-size', '30px');
    panel().style.setProperty('--p-confirmdialog-message-color', 'rgb(1, 2, 3)');
    expect(getComputedStyle(icon).fontSize).toBe('30px');
    expect(getComputedStyle(message()).color).toBe('rgb(1, 2, 3)');
  });
});

describe('MCConfirmationService', () => {
  it('should warn the developer when there is no window to ask in', () => {
    const warn = spyOn(console, 'warn');
    const service = TestBed.inject(MCConfirmationService);
    service.confirm({ message: 'Sure?' });
    expect(warn).toHaveBeenCalledTimes(1);

    TestBed.createComponent(MCConfirmDialogComponent);
    service.confirm({ message: 'Sure?' });
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
