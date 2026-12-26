import { Component, ChangeDetectionStrategy, ViewEncapsulation } from '@angular/core';
import { MCCoreComponent } from '../mc-core-component';
import { MCComponent } from '../../entities/mc-component';


@Component({
    selector: 'mc-avatar',
    templateUrl: './avatar.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './avatar.component.css',
    encapsulation: ViewEncapsulation.None
})
export class AvatarComponent extends MCCoreComponent {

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
