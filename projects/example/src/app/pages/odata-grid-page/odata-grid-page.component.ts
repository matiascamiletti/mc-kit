import { Component, ChangeDetectionStrategy } from '@angular/core';
import { MCOdataGridPage } from '../../../../../mckit/odata/src/lib/pages/odata-grid-page/odata-grid-page.component';
import { CommonModule } from '@angular/common';
import { MCPageTitleComponent } from '../../../../../mckit/layout-axis/src/public-api';
import { OdataPageComponent } from '../odata-page/odata-page.component';
import { MCActionsColumn, MCTdTemplateDirective, MCThTemplateDirective } from '../../../../../mckit/table/src/public-api';
import { MCItemGridTemplateDirective, MCRightHeaderTemplateDirective } from '../../../../../mckit/odata/src/public-api';
import { CheckboxModule } from 'primeng/checkbox';
import { MCCardComponent } from '@mckit/core';

@Component({
  selector: 'app-odata-grid-page',
  imports: [
    CommonModule,
    MCPageTitleComponent,
    MCOdataGridPage,
    MCItemGridTemplateDirective,
    MCCardComponent,
    MCThTemplateDirective, MCTdTemplateDirective, MCActionsColumn, MCRightHeaderTemplateDirective, CheckboxModule
  ],
  templateUrl: './odata-grid-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './odata-grid-page.component.scss',
})
export class OdataGridPageComponent extends OdataPageComponent {

}
