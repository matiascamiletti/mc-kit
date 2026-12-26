import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { MCLoaderService } from '../../services/loader.service';
import { MCSpinnerComponent } from '../spinner/spinner.component';

@Component({
    selector: 'mc-spinner-full-screen',
    imports: [MCSpinnerComponent],
    templateUrl: './spinner-full-screen.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './spinner-full-screen.component.css'
})
export class MCSpinnerFullScreenComponent {
  loaderService = inject(MCLoaderService);

  isLoading = this.loaderService.isLoading;
}
