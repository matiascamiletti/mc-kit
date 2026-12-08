import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { MCItemFilter } from '../../entities/item-filter';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'mc-item-quick-filter',
    imports: [CommonModule],
    templateUrl: './item-quick-filter.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './item-quick-filter.component.css'
})
export class ItemQuickFilterComponent {
  item = input.required<MCItemFilter>();
  isActive = input<boolean>();
}
