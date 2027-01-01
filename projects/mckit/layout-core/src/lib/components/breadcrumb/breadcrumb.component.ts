import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MCTooltipDirective } from '../../directives/tooltip.directive';
import { MCBreadcrumbItem } from '../../entities/breadcrumb-item';

/** Where a page is in the application: the levels above it, usually with a link, and the page itself. */
@Component({
  selector: 'mc-breadcrumb',
  imports: [NgTemplateOutlet, RouterLink, MCTooltipDirective],
  templateUrl: './breadcrumb.component.html',
  styleUrl: './breadcrumb.component.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MCBreadcrumbComponent {
  readonly items = input<readonly MCBreadcrumbItem[]>();

  protected readonly visibleItems = computed(() => (this.items() ?? []).filter(({ visible }) => visible !== false));

  protected onClick(originalEvent: Event, item: MCBreadcrumbItem): void {
    if (!item.disabled) item.command?.({ originalEvent, item });
  }
}
