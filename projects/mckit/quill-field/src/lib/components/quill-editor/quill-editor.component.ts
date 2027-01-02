import {
  afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, ErrorHandler, forwardRef, inject, input, NgZone,
  signal, viewChild, ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import type Quill from 'quill';

/**
 * A rich text editor for Angular forms, made with Quill. The form gets the text as HTML, or `null` when the editor is empty.
 * Quill needs a document, so it is loaded only in the browser.
 */
@Component({
  selector: 'mc-quill-editor',
  templateUrl: './quill-editor.component.html',
  styleUrl: './quill-editor.component.css',
  // Quill creates its own elements, which would not get the attributes of the emulated encapsulation.
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'mc-quill-editor',
    '[class.mc-quill-editor-disabled]': 'disabled()',
    '(focusout)': 'onFocusOut($event)',
  },
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => MCQuillEditorComponent), multi: true }],
})
export class MCQuillEditorComponent implements ControlValueAccessor {
  /** Height of the text in pixels, without the toolbar. By default, the one of its content. */
  readonly height = input<number>();

  protected readonly disabled = signal(false);

  private readonly toolbar = viewChild.required<ElementRef<HTMLElement>>('toolbar');
  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);
  private readonly errorHandler = inject(ErrorHandler);
  private readonly destroyRef = inject(DestroyRef);
  private quill?: Quill;
  /** What the form wrote, which can come before Quill is loaded. */
  private value: string | null = null;
  private onChange: (value: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    afterNextRender(() => {
      import('quill')
        .then(({ default: QuillEditor }) => {
          if (!this.destroyRef.destroyed) this.createEditor(QuillEditor);
        })
        .catch(error => this.errorHandler.handleError(error));
    });
  }

  writeValue(value: string | null | undefined): void {
    this.value = value ?? null;
    this.showValue();
  }

  registerOnChange(onChange: (value: string | null) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
    this.quill?.enable(!isDisabled);
  }

  /** The toolbar and the box of the links are part of the field. */
  protected onFocusOut({ relatedTarget }: FocusEvent): void {
    if (!this.host.nativeElement.contains(relatedTarget as Node | null)) this.onTouched();
  }

  private createEditor(QuillEditor: typeof Quill): void {
    const quill = new QuillEditor(this.content().nativeElement, {
      modules: { toolbar: this.toolbar().nativeElement },
      readOnly: this.disabled(),
      theme: 'snow',
    });
    this.quill = quill;
    this.showValue();
    quill.on('text-change', (_delta, _previous, source) => {
      if (source !== 'user') return;
      // Quill listens out of the zone of Angular.
      this.zone.run(() => {
        this.onChange(quill.editor.isBlank() ? null : quill.getSemanticHTML());
        this.onTouched();
      });
    });
  }

  private showValue(): void {
    if (!this.quill) return;
    this.quill.setContents(this.quill.clipboard.convert({ html: this.value ?? '' }));
    // So undo does not take away what the form wrote.
    this.quill.history.clear();
  }
}
