import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CardModule } from 'primeng/card';
import { BreadcrumbModule } from 'primeng/breadcrumb';
import { MenuItem } from 'primeng/api';



@Component({
    selector: 'mc-simple-page',
    imports: [CardModule, BreadcrumbModule],
    templateUrl: './simple-page.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './simple-page.component.css'
})
export class MCSimplePage {
  @Input() breadcrumb: MenuItem[] | undefined;
  @Input() title: string | undefined;
  @Input() subtitle: string | undefined;
}
