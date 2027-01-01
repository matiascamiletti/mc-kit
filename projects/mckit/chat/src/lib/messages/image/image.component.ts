import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, ChangeDetectionStrategy, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { MCBaseMessageComponent } from '../base-message.component';

@Component({
  selector: 'mc-message-image',
  imports: [CommonModule],
  templateUrl: './image.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './image.component.css'
})
export class MCMessageImageComponent extends MCBaseMessageComponent {
  protected readonly opened = signal(false);
  /** In degrees. */
  protected readonly rotation = signal(0);
  /** In percent. */
  protected readonly zoom = signal(100);
  private readonly preview = viewChild.required<ElementRef<HTMLDialogElement>>('preview');

  constructor() {
    super();
    const document = inject(DOCUMENT);
    // The page does not scroll behind the image.
    effect(onCleanup => {
      if (!this.opened()) return;
      const { body, documentElement, defaultView } = document;
      const { overflow, paddingRight } = body.style;
      const scrollbar = (defaultView?.innerWidth ?? 0) - documentElement.clientWidth;
      // The space of the scrollbar, so that the page does not move when it goes away.
      if (scrollbar > 0) body.style.paddingRight = `calc(${getComputedStyle(body).paddingRight} + ${scrollbar}px)`;
      body.style.overflow = 'hidden';
      onCleanup(() => Object.assign(body.style, { overflow, paddingRight }));
    });
  }

  protected open(): void {
    this.rotation.set(0);
    this.zoom.set(100);
    this.preview().nativeElement.showModal();
    this.opened.set(true);
  }

  protected rotate(degrees: number): void {
    this.rotation.update(rotation => rotation + degrees);
  }

  protected zoomBy(percent: number): void {
    this.zoom.update(zoom => zoom + percent);
  }
}
