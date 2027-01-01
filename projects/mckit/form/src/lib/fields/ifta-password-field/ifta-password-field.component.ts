
import { Component, ChangeDetectionStrategy, computed } from '@angular/core';
import { IftaLabelModule } from 'primeng/iftalabel';
import { MCPasswordComponent } from '@mckit/core';
import { MCFieldComponent } from '../mc-field.component';
import { MCField } from '../../entities/mc-field';
import { MCIftaField } from '../../entities/mc-ifta-field';
import { ReactiveFormsModule, ValidatorFn } from '@angular/forms';

@Component({
    selector: 'mc-ifta-password-field',
    imports: [ReactiveFormsModule, IftaLabelModule, MCPasswordComponent],
    templateUrl: './ifta-password-field.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './ifta-password-field.component.css'
})
export class IftaPasswordFieldComponent extends MCFieldComponent {

    /** The fields made with `init` have the `extra` options directly in the configuration. */
    protected readonly extra = computed(() => ({ ...this.field().config, ...this.field().config.extra }));

    generatePassword() {
        const specials = "!@#$%^&*()-_=+";
        const numbers = "0123456789";
        const lowers = "abcdefghijklmnopqrstuvwxyz";
        const uppers = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        const charset = lowers + uppers + numbers + specials;

        let password = "";
        password += lowers.charAt(Math.floor(Math.random() * lowers.length));
        password += uppers.charAt(Math.floor(Math.random() * uppers.length));
        password += numbers.charAt(Math.floor(Math.random() * numbers.length));
        password += specials.charAt(Math.floor(Math.random() * specials.length));

        for (let i = 0; i < 12; ++i) {
            password += charset.charAt(Math.floor(Math.random() * charset.length));
        }

        password = password.split('').sort(() => 0.5 - Math.random()).join('');

        this.control()?.setValue(password);
        this.control()?.markAsDirty();
    }
}

export class IftaPasswordField {

    static init(key: string | undefined, label: string, config?: {
        validators?: ValidatorFn[],
        default_value?: any,
        disabled?: boolean,
        extra?: any
    }): MCField {
        return MCIftaField.init({
            key: key,
            component: IftaPasswordFieldComponent,
            label: label,
            validators: config?.validators,
            default_value: config?.default_value,
            disabled: config?.disabled,
            extra: config?.extra
        });
    }

}
