import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ICON_PATHS, IconName } from './icon-paths';

@Component({
  selector: 'svg[mcTableIcon]',
  template: `<svg:path [attr.d]="path()" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[attr.data-p-icon]': 'name()',
    width: '20',
    height: '20',
    viewBox: '0 0 20 20',
    fill: 'none',
    'aria-hidden': 'true',
  },
})
export class TableIcon {
  readonly name = input.required<IconName>({ alias: 'mcTableIcon' });

  protected readonly path = computed(() => ICON_PATHS[this.name()]);
  protected readonly classes = computed(() => `p-icon-${this.name()}`);
}
