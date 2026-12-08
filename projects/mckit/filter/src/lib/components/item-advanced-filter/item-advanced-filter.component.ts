import { Component, computed, input, output, OnInit, signal, inject, DestroyRef, ChangeDetectionStrategy } from '@angular/core';
import { MCFilter, MCTypeFilter } from '../../entities/filter';
import { MCConditionResult, MCResultFilter } from '../../entities/result';

import { SelectModule } from 'primeng/select';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import {
  AutoCompleteCompleteEvent,
  AutoCompleteModule,
} from 'primeng/autocomplete';
import { MCItemFilter } from '../../entities/item-filter';
import { MultiSelectModule, MultiSelectFilterEvent } from 'primeng/multiselect';
import { Subscription } from 'rxjs';
import { switchMap, catchError, tap } from 'rxjs/operators';
import { of } from 'rxjs';
import { MCFilterStore } from '../../stores/filter.store';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TypeFilterTextComponent } from '../../types/type-filter-text/type-filter-text.component';

// Define interface for grouped options
interface OptionGroup {
  label: string;
  items: MCItemFilter[];
}

@Component({
  selector: 'mc-item-advanced-filter',
  standalone: true,
  imports: [
    FormsModule,
    TypeFilterTextComponent,
    InputTextModule,
    ButtonModule,
    AutoCompleteModule,
    MultiSelectModule,
    SelectModule
],
  templateUrl: './item-advanced-filter.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './item-advanced-filter.component.scss',
})
export class ItemAdvancedFilterComponent implements OnInit {

  filterStorage = input.required<MCFilterStore>();

  result = input.required<MCResultFilter>();

  isFirst = input.required<boolean>();
  isChildren = input.required<boolean>();

  operators = MCResultFilter.getOperators();
  conditions = MCResultFilter.getConditions();
  operatorWhere = [{ label: 'Where', value: 'where' }];

  eTypeFilter = MCTypeFilter;
  eConditionResult = MCConditionResult;

  filters = signal<MCFilter[]>([])

  onChangeFilter() {
    this.result().value = undefined;
  }

  clickAddFilter(): void {
    let childrens = this.result().childrens ?? [];
    childrens.push(new MCResultFilter());

    this.result().childrens = childrens;
    this.filterStorage().emitUpdate();
  }

  clickRemoveFilter(): void {
    if (this.isChildren()) {
      this.filterStorage()?.removeResultInChildrenMain(this.result());
    } else {
      this.filterStorage()?.removeResultMain(this.result());
    }

    this.filterStorage()?.emitUpdate();
  }

  loadFilters() {
    this.filters.set(this.filterStorage().getFilters());
  }











  filteredOptions: MCItemFilter[] = [];
  // Store all available options for filtering locally
  availableOptions: MCItemFilter[] = [];


  // Loading state
  isLoading = false;

  // Add a property to store the current subscription
  private currentSubscription: Subscription | null = null;

  ngOnInit() {
    this.loadFilters();



    // Load initial values for multiselect autocomplete if they exist
    const currentResult = this.result();
    if (currentResult?.filter?.type === MCTypeFilter.MULTISELECT_AUTOCOMPLETE) {
      // If we have selectedOptions from local storage reconstruction, use those
      if (
        currentResult.selectedOptions &&
        currentResult.selectedOptions.length > 0
      ) {
        this.filteredOptions = [...currentResult.selectedOptions];
        this.availableOptions = [...currentResult.selectedOptions];
      }
      // Otherwise, try to convert values to MCItemFilter format if needed
      else if (currentResult.value && Array.isArray(currentResult.value)) {
        // Convert values back to MCItemFilter format if they're not already
        this.filteredOptions = currentResult.value.map((value: unknown) => {
          if (
            typeof value === 'object' &&
            value !== null &&
            'label' in value &&
            'value' in value
          ) {
            return value as MCItemFilter;
          }
          return { label: String(value), value: value } as MCItemFilter;
        });

        // Store the reconstructed options in selectedOptions
        currentResult.selectedOptions = [...this.filteredOptions];
        this.availableOptions = [...this.filteredOptions];
      }
    } else if (currentResult?.filter?.type === MCTypeFilter.MULTISELECT) {
      // Initialize the available options with the filter's options
      if (currentResult.filter?.options) {
        this.availableOptions = [...currentResult.filter.options];
      }
    }
  }





  onRefreshColumn() {
    const currentResult = this.result();
    if (currentResult) {
      currentResult.value = undefined;
      currentResult.selectedOptions = undefined;
      this.filteredOptions = [];
      this.availableOptions = [];

      // For multiselect, initialize availableOptions with filter options
      if (
        currentResult.filter?.type === MCTypeFilter.MULTISELECT &&
        currentResult.filter?.options
      ) {
        this.availableOptions = [...currentResult.filter.options];
      }

      if (currentResult.filter?.isShowConditions == false) {
        currentResult.condition = MCConditionResult.EQUALS;
      }

      if (
        currentResult.filter?.type == MCTypeFilter.MULTISELECT ||
        currentResult.filter?.type == MCTypeFilter.MULTISELECT_AUTOCOMPLETE
      ) {
        currentResult.condition = MCConditionResult.IN;
        currentResult.value = [];
        if (currentResult.filter?.type == MCTypeFilter.MULTISELECT_AUTOCOMPLETE) {
          currentResult.selectedOptions = [];
        }
      }

      this.emitFiltersChanged();
    }
  }

  onFilterAutocomplete(
    event: AutoCompleteCompleteEvent | MultiSelectFilterEvent
  ) {
    const currentResult = this.result();
    if (!currentResult?.filter) return;

    if (this.currentSubscription) {
      this.currentSubscription.unsubscribe();
    }

    // For multiselect with autocomplete, we need to handle server filtering
    if (
      currentResult.filter?.type === MCTypeFilter.MULTISELECT_AUTOCOMPLETE &&
      currentResult.filter?.data?.filter
    ) {
      const query = 'query' in event ? event.query : event.filter;

      // Set loading state to true before making the request
      this.isLoading = true;

      // Use switchMap to handle the request and cancel previous ones
      this.currentSubscription = currentResult.filter.data
        .filter(query)
        .pipe(
          switchMap((data: Array<MCItemFilter>) => {
            // Sort new data alphabetically
            const sortedData = this.sortAlphabetically([...data]);

            // Add new results to our available options
            const existingValues = new Set(
              this.availableOptions.map((opt) => opt.value)
            );
            const newOptions = sortedData.filter(
              (opt) => !existingValues.has(opt.value)
            );

            if (newOptions.length > 0) {
              this.availableOptions = [...this.availableOptions, ...newOptions];
              this.sortAlphabetically(this.availableOptions);
            }

            const selectedValues = new Set(currentResult.value || []);
            const selectedOptions = this.availableOptions.filter((opt) =>
              selectedValues.has(opt.value)
            );

            let filteredAvailableOptions = sortedData;

            const filteredOptionsSet = new Set(
              filteredAvailableOptions.map((opt) => opt.value)
            );
            const missingSelectedOptions = selectedOptions.filter(
              (opt) => !filteredOptionsSet.has(opt.value)
            );

            this.sortAlphabetically(missingSelectedOptions);

            this.filteredOptions = [
              ...missingSelectedOptions,
              ...filteredAvailableOptions,
            ];

            this.isLoading = false;
            return of(data);
          }),
          catchError((err: Error) => {
            console.error('Error loading autocomplete options:', err);
            this.isLoading = false;
            return of([]);
          })
        )
        .subscribe();
    } else if (currentResult?.filter?.data?.filter) {
      const query = 'query' in event ? event.query : event.filter;

      this.isLoading = true;

      this.currentSubscription = currentResult.filter.data
        .filter(query)
        .pipe(
          switchMap((data: Array<MCItemFilter>) => {
            this.filteredOptions = this.sortAlphabetically([...data]);
            this.isLoading = false;
            return of(data);
          }),
          catchError((err: Error) => {
            console.error('Error loading autocomplete options:', err);
            this.isLoading = false;
            return of([]);
          })
        )
        .subscribe();
    }
  }

  // Method to group options with selected ones at the top
  getGroupedOptions(
    options: MCItemFilter[] = [],
    selectedValues: any[] = []
  ): OptionGroup[] {
    if (!options || options.length === 0) {
      return [];
    }

    // Create sets for faster lookups
    const selectedValuesSet = new Set(selectedValues);

    // Separate selected and unselected options
    const selectedOptions: MCItemFilter[] = [];
    const unselectedOptions: MCItemFilter[] = [];

    options.forEach((option) => {
      if (selectedValuesSet.has(option.value)) {
        selectedOptions.push(option);
      } else {
        unselectedOptions.push(option);
      }
    });

    // Sort options alphabetically by label
    this.sortAlphabetically(selectedOptions);
    this.sortAlphabetically(unselectedOptions);

    // Create the grouped structure
    const result: OptionGroup[] = [];

    // Only add the selected group if there are selected options
    if (selectedOptions.length > 0) {
      result.push({
        label: 'Selected',
        items: selectedOptions,
      });
    }

    // Add the available options
    if (unselectedOptions.length > 0) {
      result.push({
        label: 'Available',
        items: unselectedOptions,
      });
    }

    return result;
  }

  // Add this method to capture multiselect value changes and update selectedOptions
  onMultiselectChange(event: any) {
    const currentResult = this.result();
    if (
      currentResult &&
      currentResult.filter?.type === MCTypeFilter.MULTISELECT_AUTOCOMPLETE
    ) {
      // Get the selected values
      const selectedValues = event.value;

      // Find the corresponding complete options with labels from availableOptions
      const selectedCompleteOptions = selectedValues.map((val: any) => {
        const option = this.availableOptions.find((opt) => opt.value === val);
        return option || { label: String(val), value: val };
      });

      // Update the selectedOptions in the result
      currentResult.selectedOptions = selectedCompleteOptions;

      // Make sure that selected options are always in the filtered options list
      if (selectedCompleteOptions.length > 0) {
        const existingValues = new Set(
          this.availableOptions.map((opt) => opt.value)
        );
        const newSelectedOptions = selectedCompleteOptions.filter(
          (opt: MCItemFilter) => !existingValues.has(opt.value)
        );

        if (newSelectedOptions.length > 0) {
          this.availableOptions = [
            ...this.availableOptions,
            ...newSelectedOptions,
          ];
          this.filteredOptions = [
            ...this.filteredOptions,
            ...newSelectedOptions,
          ];

          // Sort the options
          this.sortAlphabetically(this.availableOptions);
          this.sortAlphabetically(this.filteredOptions);
        }
      }

      this.emitFiltersChanged();
    }
  }

  // Method to handle dropdown being shown
  onShowDropdown() {
    const currentResult = this.result();
    if (currentResult?.filter?.type === MCTypeFilter.MULTISELECT_AUTOCOMPLETE) {
      // When the dropdown is shown, display all available options - sorted alphabetically
      this.filteredOptions = this.sortAlphabetically([
        ...this.availableOptions,
      ]);
      this.isLoading = false;
    }
  }

  // Helper method to sort options alphabetically by label
  private sortAlphabetically(options: MCItemFilter[]): MCItemFilter[] {
    return options.sort((a, b) => {
      const labelA = a.label?.toLowerCase() || '';
      const labelB = b.label?.toLowerCase() || '';
      return labelA.localeCompare(labelB);
    });
  }

  private emitFiltersChanged() {
    const currentResult = this.result();
    if (currentResult?.childrens && currentResult.childrens.length > 0) {
      //this.filtersChanged.emit(currentResult.childrens);
    }
  }

  truncatePlaceholder(placeholder: string | undefined): string {
    if (!placeholder) return '';
    return placeholder.length > 20
      ? placeholder.substring(0, 20) + '...'
      : placeholder;
  }
}
