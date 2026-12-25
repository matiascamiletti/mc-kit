
import { Component, computed, input, ChangeDetectionStrategy } from '@angular/core';
import { MCBreadcrumbItem } from '../../entities/breadcrumb-item';
import { MCBreadcrumbComponent } from '../breadcrumb/breadcrumb.component';

@Component({
  selector: 'mc-page-heading',
  imports: [MCBreadcrumbComponent],
  templateUrl: './page-heading.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './page-heading.component.scss'
})
export class MCPageHeadingComponent {

  breadcrumb = input<Array<MCBreadcrumbItem>>();
  hasBreadcrumb = computed(() => this.breadcrumb() != undefined && this.breadcrumb()!.length > 0);

  title = input<string>();
  subtitle = input<string>();
}
