import { Component, ChangeDetectionStrategy } from '@angular/core';
import { MCFieldComponent } from '../mc-field.component';

import { ReactiveFormsModule } from '@angular/forms';
import { MCTagsComponent } from '@mckit/core';
import { MCField } from '../../entities/mc-field';

@Component({
  selector: 'mc-tags-field',
  imports: [ReactiveFormsModule, MCTagsComponent],
  templateUrl: './tags-field.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './tags-field.component.css'
})
export class TagsFieldComponent extends MCFieldComponent {

}

export class TagsField {

  static init(key: string|undefined): MCField {
    return MCField.init({
      key: key,
      component: TagsFieldComponent
    });
  }

}
