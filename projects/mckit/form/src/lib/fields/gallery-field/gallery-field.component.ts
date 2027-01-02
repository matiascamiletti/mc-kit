import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { MCFile, MCMessageComponent, MCUploadFileService } from '@mckit/core';
import { MCField } from '../../entities/mc-field';
import { ArrayFieldComponent } from '../array-field/array-field.component';

import { FormArray, FormControl, ReactiveFormsModule, UntypedFormGroup } from '@angular/forms';
import { concatMap, from, tap } from 'rxjs';
import { HiddenField } from '../hidden-field/hidden-field.component';

/** The files that the user chose. */
export interface MCFileSelectEvent {
  files: ArrayLike<File>;
}

@Component({
  selector: 'mc-gallery-field',
  imports: [ReactiveFormsModule, MCMessageComponent],
  templateUrl: './gallery-field.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './gallery-field.component.css'
})
export class GalleryFieldComponent extends ArrayFieldComponent {

  isSending = signal<boolean>(false);

  /** The names of the last chosen files that are not images. */
  invalidFiles = signal<string[]>([]);

  onSelectFiles(input: HTMLInputElement) {
    const files = Array.from(input.files ?? []);
    // Without this, the browser does not tell when the same file is chosen again.
    input.value = '';

    // `accept` is only a suggestion: the user can still choose other files.
    const images = files.filter((file) => file.type.startsWith('image/'));
    this.invalidFiles.set(files.filter((file) => !images.includes(file)).map((file) => file.name));

    if (images.length > 0) {
      this.onUpload({ files: images });
    }
  }

  onUpload(event: MCFileSelectEvent) {
    this.isSending.set(true);

    // Verify if the element is FormArray
    if (!(this.group().get(this.field().key!) instanceof FormArray)) {
      // Create the form Array and set it in the group
      this.group().setControl(this.field().key!, new FormArray([]));
    }

    const service: MCUploadFileService = this.field().config.service;

    from(event.files)
    .pipe(
      concatMap((file: File) => service.upload(file)),
      tap((file: MCFile) => this.onAddFile(file))
    )
    .subscribe({
      complete: () => {
        this.isSending.set(false);
      }
    });

    
  }

  onAddFile(file: MCFile) {
    let formArray: FormArray<UntypedFormGroup> = (this.group().get(this.field().key!)) as FormArray<UntypedFormGroup>;

    let newGroup = new UntypedFormGroup({
      id: new FormControl<number|string|undefined>(file.id),
      name: new FormControl<string|undefined>(file.name),
      url: new FormControl<string|undefined>(file.url),
      size: new FormControl<number|undefined>(file.size),
      mime_type: new FormControl<string|undefined>(file.mime_type),
      alt_text: new FormControl<string>(''),
      is_primary: new FormControl<boolean>(false),
    });

    formArray.push(newGroup);
  }

  setPrimary(index: number): void {
    this.formArray().controls.forEach((group, i) => {
      group.get('is_primary')?.setValue(i === index ? 1 : 0);
    });
  }

  isPrimary(group: UntypedFormGroup): boolean {
    return group.get('is_primary')?.value === 1;
  }
}

export class GalleryField {

  static init(key: string, service: MCUploadFileService, data?: {
    labelAddButton?: string,
    labelTitlePanel?: string,
    allow_order?: boolean,
    allow_add?: boolean,
    classes?: string
  }): MCField {
    let field = MCField.init({
      key: key,
      component: GalleryFieldComponent,
    });
    field.config = {
      is_array: true,
      service: service,
      labelAddButton: data?.labelAddButton,
      labelTitlePanel: data?.labelTitlePanel,
      allow_order: data?.allow_order,
      allow_add: data?.allow_add ?? true,
      classes: data?.classes,
      fields: [
        HiddenField.init('id'),
        HiddenField.init('name'),
        HiddenField.init('url'),
        HiddenField.init('size'),
        HiddenField.init('mime_type'),
        HiddenField.init('alt_text'),
        HiddenField.init('is_primary'),
      ]
    }

    return field;
  }

}
