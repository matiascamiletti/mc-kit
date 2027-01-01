import { Component, ChangeDetectionStrategy, input, ViewEncapsulation } from '@angular/core';
import { MCCoreComponent } from '../mc-core-component';
import { MCComponent } from '../../entities/mc-component';

/** The image of a person or, when there is none, their initials. `MCAvatar` shows it, and it is also a tag. */
@Component({
    selector: 'mc-avatar',
    templateUrl: './avatar.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './avatar.component.css',
    encapsulation: ViewEncapsulation.None,
    host: { '[class.mc-avatar-tag]': '!component' }
})
export class AvatarComponent extends MCCoreComponent {
  /** With an image, it is its alternative text. */
  readonly label = input<string | null>();
  /** URL of the image. */
  readonly image = input<string | null>();
  readonly size = input<'normal' | 'large' | 'xlarge'>('large');
  readonly shape = input<'circle' | 'square'>('square');
  /** Classes for the avatar itself. The ones of `class` go around it. */
  readonly styleClass = input<string>('');
}

export class MCAvatar extends MCComponent {
  constructor(config: {
    label?: string,
    image?: string,
    size?: 'large' | 'xlarge',
    shape?: 'circle' | 'square',
    class?: string,
  }) {
    super(AvatarComponent);
    this.config = {
      label: config.label,
      image: config.image,
      size: config.size ?? 'large',
      shape: config.shape ?? 'square',
      class: config.class ?? '',
    };
  }
}
