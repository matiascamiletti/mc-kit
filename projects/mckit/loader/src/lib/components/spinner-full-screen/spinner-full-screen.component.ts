import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MCLoaderService } from '../../services/loader.service';

@Component({
    selector: 'mc-spinner-full-screen',
    imports: [ProgressSpinnerModule],
    templateUrl: './spinner-full-screen.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './spinner-full-screen.component.css'
})
export class MCSpinnerFullScreenComponent {
  loaderService = inject(MCLoaderService);

  isLoading = this.loaderService.isLoading;
}
