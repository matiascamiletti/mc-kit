
import { Component, input, ViewEncapsulation, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'mc-split-page',
  imports: [],
  templateUrl: './split-page.component.html',
  styleUrl: './split-page.component.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  encapsulation: ViewEncapsulation.None,
})
export class MCSplitPageComponent {
  leftImage = input<string>();
  leftTitle = input<string>();
  leftSubtitle = input<string>();

  rightTitle = input<string>();
  rightSubtitle = input<string>();
  rightText = input<string>();
}
