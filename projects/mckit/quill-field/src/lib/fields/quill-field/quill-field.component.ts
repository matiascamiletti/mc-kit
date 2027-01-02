
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MCField, MCFieldComponent } from '@mckit/form';
import { MCQuillEditorComponent } from '../../components/quill-editor/quill-editor.component';

@Component({
  selector: 'mc-quill-field',
  imports: [ReactiveFormsModule, MCQuillEditorComponent],
  templateUrl: './quill-field.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './quill-field.component.css'
})
export class QuillFieldComponent extends MCFieldComponent {

}

export class QuillField {

  static init(key: string|undefined, extra?: { height: number}): MCField {
    let extraData = {
      height: extra?.height || 250
    };
    return MCField.init({
      key: key,
      component: QuillFieldComponent,
      extra: extraData
    });
  }

}
