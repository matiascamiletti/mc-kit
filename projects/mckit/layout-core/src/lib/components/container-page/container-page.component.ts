import { CommonModule } from '@angular/common';
import { Component, contentChild, input, signal, ChangeDetectionStrategy } from '@angular/core';
import { MCBreadcrumbItem } from '../../entities/breadcrumb-item';
import { MCPageHeadingComponent } from '../page-heading/page-heading.component';
import { MCRightHeaderPageTemplateDirective } from '../../directives/mc-right-header-page-template.directive';

@Component({
  selector: 'mc-container-page',
  imports: [CommonModule, MCPageHeadingComponent, MCRightHeaderPageTemplateDirective],
  templateUrl: './container-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './container-page.component.css'
})
export class MCContainerPageComponent {
  breadcrumb = input<Array<MCBreadcrumbItem>>();

  title = input<string>();
  subtitle = input<string>();

  /** With `false` there is no "More options" button: small screens show all the actions of the page from the start. */
  hasMoreOptions = input<boolean>(true);
  isShowMoreOptions = signal<boolean>(false);

  rightHeaderTemplate = contentChild(MCRightHeaderPageTemplateDirective);

  toggleMoreOptions() {
    this.isShowMoreOptions.set(!this.isShowMoreOptions());
  }
}
