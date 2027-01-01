
import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { MCTooltipDirective } from '@mckit/layout-core';

@Component({
  selector: 'mc-actions-column',
  imports: [MCTooltipDirective],
  templateUrl: './actions-column.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './actions-column.component.css'
})
export class MCActionsColumn {

  item = input.required<any>();

  hasEdit = input(true);
  hasRemove = input(true);

  onEdit = output<any>();
  onRemove = output<any>();

  onClickEdit() {
    this.onEdit.emit(this.item());
  }

  onClickRemove() {
    this.onRemove.emit(this.item());
  }
}
