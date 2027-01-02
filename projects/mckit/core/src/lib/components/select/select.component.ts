import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, output } from '@angular/core';
import { MCSelectChangeEvent } from '../../entities/mc-select';
import { deepEquals } from '../../helpers/deep-equals.helper';
import { SelectBase } from './select-base';
import { optionLabel, SelectOption, toSelectOption } from './select-option';

/**
 * A field for Angular forms to choose one option of a list. The list goes in the body, so nothing cuts it off. The focus
 * stays in the field, or in the search field of the list, and the list shows which option is active.
 */
@Component({
  selector: 'mc-select',
  templateUrl: './select.component.html',
  styleUrl: './select.component.css',
  // The form does not notify when its control becomes invalid or dirty, so it is read in each check.
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { class: 'mc-select' },
})
export class MCSelectComponent extends SelectBase {
  readonly onChange = output<MCSelectChangeEvent>();

  protected override readonly text = computed(() => {
    const selected = this.allOptions().find(option => this.isSelected(option));
    if (selected) return selected.label;
    // The value is a whole option, so its text is known even if it is not in the list.
    return this.optionValue() ? '' : optionLabel(this.value(), this.optionLabel());
  });
  protected override readonly allOptions = computed(() =>
    (this.options() ?? []).map(option => toSelectOption(option, this.optionLabel(), this.optionValue())));

  constructor() {
    super();
    // Once the list is in its place, or the page would scroll to it.
    afterRenderEffect(() => this.searchField()?.nativeElement.focus({ preventScroll: true }));
  }

  override writeValue(value: unknown): void {
    super.writeValue(value);
    this.search.set('');
  }

  protected override choose(option: SelectOption | undefined): void {
    if (option?.isDisabled) return;
    if (option && !this.isSelected(option)) {
      this.value.set(option.value);
      this.notifyChange(option.value);
      this.onChange.emit({ value: option.value });
    }
    this.close();
    this.focusField();
  }

  protected override isSelected(option: SelectOption): boolean {
    return deepEquals(option.value, this.value());
  }
}
