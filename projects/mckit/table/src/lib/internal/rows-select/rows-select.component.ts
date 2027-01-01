import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { Dropdown } from '../dropdown/dropdown.directive';
import { TableIcon } from '../icon/icon.component';

/** Dropdown to choose the page size. */
@Component({
  selector: 'p-select',
  imports: [TableIcon],
  templateUrl: './rows-select.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  host: {
    class: 'p-select p-component p-inputwrapper p-inputwrapper-filled',
    '[id]': 'id',
    '[class.p-disabled]': 'disabled()',
    '[class.p-focus]': 'focused()',
    '[class.p-inputwrapper-focus]': 'focused() || open()',
    '[class.p-select-open]': 'open()',
  },
})
export class RowsSelect extends Dropdown {
  readonly options = input.required<readonly number[]>();
  readonly value = input.required<number>();
  readonly label = input.required<string>();
  readonly disabled = input(false);
  readonly valueChange = output<number>();

  protected readonly focused = signal(false);

  protected override labels(): readonly string[] {
    return this.options().map(String);
  }

  protected override initialIndex(): number {
    return this.options().indexOf(this.value());
  }

  protected override onHostClick(event: MouseEvent) {
    if (!this.disabled()) super.onHostClick(event);
  }

  protected override onKeyDown(event: KeyboardEvent) {
    if (this.disabled()) return;
    if (event.code === 'Tab' && this.open()) this.accept();
    else super.onKeyDown(event);
  }

  protected override confirm() {
    this.accept();
  }

  protected override accept() {
    this.choose(this.activeIndex());
  }

  protected onOptionClick(index: number) {
    this.choose(index);
    this.focusCombobox();
  }

  private choose(index: number) {
    const option = this.options()[index];
    this.hide();
    if (option !== undefined && option !== this.value()) this.valueChange.emit(option);
  }
}
