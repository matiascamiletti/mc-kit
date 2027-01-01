import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * The content of a step. It is created from the start and lives as long as the panel, so a form keeps what was written in
 * it, but it is only in the page while its step is the current one: the fields of two steps can have the same `id`.
 */
@Component({
  selector: 'mc-step-panel',
  template: '@if (active()) {<ng-content />}',
  styles: ':host { display: block; } :host([hidden]) { display: none; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[hidden]': '!active()' },
})
export class MCStepPanelComponent {
  readonly active = input.required<boolean>();
}
