import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MCConfirmation } from '../../entities/mc-confirmation';
import { MCConfirmationService } from '../../services/mc-confirmation.service';
import { MCDialogComponent } from '../dialog/dialog.component';

let lastId = 0;

/** The window where `MCConfirmationService` asks the user. */
@Component({
  selector: 'mc-confirm-dialog',
  imports: [MCDialogComponent],
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MCConfirmDialogComponent {
  protected readonly messageId = `mc-confirm-dialog-message-${++lastId}`;
  protected readonly visible = signal(false);
  /** It stays when the window closes, because its text is still seen while it goes away. */
  protected readonly confirmation = signal<MCConfirmation>({});

  constructor() {
    inject(MCConfirmationService).confirmations$.pipe(takeUntilDestroyed()).subscribe(confirmation => {
      this.confirmation.set(confirmation);
      this.visible.set(true);
    });
  }

  protected answer(answer: 'accept' | 'reject'): void {
    if (!this.visible()) return;
    // First, so the answer can ask something else.
    this.visible.set(false);
    this.confirmation()[answer]?.();
  }
}
