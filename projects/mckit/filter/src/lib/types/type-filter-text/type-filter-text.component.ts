
import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { MCResultFilter } from '../../entities/result';

@Component({
  selector: 'mc-type-filter-text',
  imports: [FormsModule, InputTextModule],
  templateUrl: './type-filter-text.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './type-filter-text.component.css'
})
export class TypeFilterTextComponent {
  result = input.required<MCResultFilter>();
}
