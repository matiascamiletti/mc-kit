import { Component, ChangeDetectionStrategy } from '@angular/core';
import { MCCoreComponent } from '../../../../../mckit/core/src/public-api';

@Component({
    selector: 'app-item-custom-menu',
    imports: [],
    templateUrl: './item-custom-menu.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './item-custom-menu.component.scss'
})
export class ItemCustomMenuComponent extends MCCoreComponent {

}
