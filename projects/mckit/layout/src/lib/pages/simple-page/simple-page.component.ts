import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { MCBreadcrumbComponent, MCBreadcrumbItem } from '@mckit/layout-core';
import { MCCardComponent } from '@mckit/core';



@Component({
    selector: 'mc-simple-page',
    imports: [MCCardComponent, MCBreadcrumbComponent],
    templateUrl: './simple-page.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './simple-page.component.css'
})
export class MCSimplePage {
  @Input() breadcrumb: MCBreadcrumbItem[] | undefined;
  @Input() title: string | undefined;
  @Input() subtitle: string | undefined;
}
