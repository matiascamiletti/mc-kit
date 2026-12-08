import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { MCBaseAuthPageConfig } from '../../entities/mc-base-auth-page-config';
import { MCAuthModel } from '../../entities/mc-auth-model';


@Component({
    selector: 'mc-auth-half',
    imports: [],
    templateUrl: './auth-half.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './auth-half.component.scss'
})
export class MCAuthHalfComponent {
  @Input() config!: MCAuthHalfConfig;
  @Output() submit = new EventEmitter<MCAuthModel>();


}

export class MCAuthHalfConfig extends MCBaseAuthPageConfig {
  image?: string;
}
