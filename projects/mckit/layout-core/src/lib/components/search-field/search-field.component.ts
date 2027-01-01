import { Component, inject, input, OnDestroy, OnInit, output, signal, ChangeDetectionStrategy, ViewEncapsulation } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { StorageMap } from '@ngx-pwa/local-storage';
import { debounceTime, Subscription } from 'rxjs';

@Component({
  selector: 'mc-search-field',
  imports: [ReactiveFormsModule],
  templateUrl: './search-field.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './search-field.component.css',
  encapsulation: ViewEncapsulation.None
})
export class MCSearchField implements OnInit, OnDestroy {
  key = input<string>();
  hasStorage = input<boolean>(true);
  placeholder = input<string>('Search...');

  onSearch = output<string>();

  isLoading = signal<boolean>(false);

  storageService = inject(StorageMap);

  input = new FormControl<string>('');
  inputSubscription?: Subscription;
  inputActive = signal<boolean>(false);

  ngOnInit(): void {
    this.loadInput();
    this.loadStorage();
  }

  ngOnDestroy(): void {
    this.inputSubscription?.unsubscribe();
  }

  stopLoading() {
    this.isLoading.set(false);
  }

  loadInput() {
    this.inputSubscription = this.input.valueChanges
    .pipe(debounceTime(300))
    .subscribe((value: string|null) => {
      this.isLoading.set(true);
      this.onSearch.emit(value ?? '');
      this.inputActive.set(value != null && value != '');
      this.saveStorage(value);
    });
  }

  saveStorage(query: string|null) {
    if(this.key() == undefined || this.key() == '' || this.hasStorage() == false) {
      return;
    }

    this.storageService.set(this.getKey(), query).subscribe(() => {});
  }

  loadStorage() {
    if(this.key() == undefined || this.key() == '' || this.hasStorage() == false) {
      return;
    }

    this.storageService.get(this.getKey())
    .subscribe((value: any) => {
      this.input.setValue(value);
    });
  }

  getKey(): string {
    return this.key() + '_search';
  }
}
