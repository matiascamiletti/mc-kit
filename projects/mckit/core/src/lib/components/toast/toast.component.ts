import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy, Component, computed, ElementRef, inject, PLATFORM_ID, signal, ViewEncapsulation, WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MCToastMessage } from '../../entities/mc-toast-message';
import { MCToastService } from '../../services/mc-toast.service';
import { MCToastMessageComponent } from './toast-message.component';

/** How many messages are seen at the same time. The older ones wait behind until there is room. */
const MAX_VISIBLE = 3;
/** Pixels between the messages, and the ones that each message shows below the next one while they are stacked. */
const GAP = 8;

interface Toast {
  readonly message: MCToastMessage;
  readonly height: WritableSignal<number>;
}

/**
 * Where the messages of `MCToastService` are shown: the top right corner of the screen, above everything else, dialogs
 * included. They are stacked, the newest one in front. With the pointer or the focus on them, they spread out and wait.
 */
@Component({
  selector: 'mc-toast',
  imports: [MCToastMessageComponent],
  templateUrl: './toast.component.html',
  styleUrl: './toast.component.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    popover: 'manual',
    '(mouseenter)': 'hovered.set(true)',
    '(mouseleave)': 'hovered.set(false)',
    '(focusin)': 'focused.set(true)',
    '(focusout)': 'focused.set(false)',
  },
})
export class MCToastComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** From the oldest to the newest. */
  private readonly toasts = signal<readonly Toast[]>([]);
  protected readonly hovered = signal(false);
  protected readonly focused = signal(false);
  protected readonly spread = computed(() => this.hovered() || this.focused());

  /** The messages and where each one goes. */
  protected readonly places = computed(() => {
    const toasts = this.toasts();
    const spread = this.spread();
    const frontHeight = toasts.at(-1)?.height();
    return toasts.map((toast, position) => {
      const newer = toasts.slice(position + 1);
      const top = newer.reduce((total, { height }) => total + height() + GAP, 0);
      return {
        toast,
        hidden: newer.length >= MAX_VISIBLE,
        // Until the height is known, the one of its text.
        height: (spread ? toast.height() : frontHeight) || null,
        transform: spread ? `translateY(${top}px)` : `translateY(${newer.length * GAP}px) scale(${1 - newer.length * 0.05})`,
      };
    });
  });

  constructor() {
    const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
    inject(MCToastService).messages$.pipe(takeUntilDestroyed()).subscribe(message => {
      // On the server nobody would see it, and its time would go by there.
      if (!isBrowser) return;
      this.raise();
      this.toasts.update(toasts => [...toasts, { message, height: signal(0) }]);
    });
  }

  protected close(toast: Toast): void {
    this.toasts.update(toasts => toasts.filter(other => other !== toast));
    // The browser may not say that the focus, or the finger, is no longer on what goes away: the next ones would wait forever.
    this.focused.set(false);
    if (!this.toasts().length) this.hovered.set(false);
  }

  /** Puts it above everything that is open now. Not with messages in it, because they would start again. */
  private raise(): void {
    const { host } = this;
    // The tests of an application may run without a real browser.
    if (!host.isConnected || !('showPopover' in host)) return;
    if (host.matches(':popover-open')) {
      if (host.childElementCount) return;
      host.hidePopover();
    }
    host.showPopover();
  }
}
