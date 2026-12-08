
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { MCSplitPageComponent } from '../../../../../mckit/layout-fuse/src/public-api';

@Component({
  selector: 'app-register-split-page',
  imports: [MCSplitPageComponent],
  templateUrl: './register-split-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './register-split-page.component.scss'
})
export class RegisterSplitPageComponent {

}
