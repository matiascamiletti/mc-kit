import { afterNextRender, Directive, DOCUMENT, DoCheck, inject, signal } from '@angular/core';
import { followThemeLayer, TableStyleVariant } from './style-layer';

/** Component that turns on the variant of the stylesheet that goes with the theme of the application. */
@Directive({ host: { '[attr.data-mc-table]': 'variant()' } })
export abstract class ThemeLayer implements DoCheck {
  private readonly document = inject(DOCUMENT);
  protected readonly variant = signal<TableStyleVariant>('');

  constructor() {
    // The theme may be added to the page while the first view is being rendered.
    afterNextRender(() => this.followTheme());
  }

  ngDoCheck() {
    // Applications may also load their theme later on.
    if (!this.variant()) this.followTheme();
  }

  private followTheme() {
    this.variant.set(followThemeLayer(this.document));
  }
}
