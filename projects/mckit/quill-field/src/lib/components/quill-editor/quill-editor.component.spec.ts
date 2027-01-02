import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import Quill from 'quill';
import { MCQuillEditorComponent } from './quill-editor.component';

@Component({
  imports: [MCQuillEditorComponent, ReactiveFormsModule],
  template: `
    @if (shown()) {
      <mc-quill-editor [formControl]="control" [height]="height()" />
    }
    <input class="next" />`,
})
class TestQuillEditorHostComponent {
  readonly control = new FormControl<string | null>('<p>Loaded</p>', Validators.required);
  readonly height = signal<number | undefined>(320);
  readonly shown = signal(true);
}

describe('MCQuillEditorComponent', () => {
  let fixture: ComponentFixture<TestQuillEditorHostComponent>;
  let control: FormControl<string | null>;

  const find = <T extends HTMLElement>(selector: string) => fixture.nativeElement.querySelector(selector) as T;
  const text = () => find('.ql-editor');
  const quill = () => Quill.find(find('.ql-container')) as Quill;
  /** As the user does: selects it all and uses a button. */
  const press = (selector: string) => {
    quill().setSelection(0, quill().getLength());
    find(selector).click();
  };
  const loadQuill = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    for (let i = 0; i < 100 && !text(); i++) await new Promise(resolve => setTimeout(resolve, 10));
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(TestQuillEditorHostComponent);
    control = fixture.componentInstance.control;
    document.body.appendChild(fixture.nativeElement);
  });

  it('should show the value of the form, without changing it', async () => {
    await loadQuill();
    expect(text().innerHTML).toBe('<p>Loaded</p>');

    control.setValue('<h1>Title</h1><p>Some <strong>text</strong></p>');
    expect(text().innerHTML).toBe('<h1>Title</h1><p>Some <strong>text</strong></p>');
    expect([control.value, control.dirty]).toEqual(['<h1>Title</h1><p>Some <strong>text</strong></p>', false]);

    control.setValue(null);
    expect(text().innerHTML).toBe('<p><br></p>');
    expect(control.value).toBeNull();
  });

  it('should show the last value that was written before Quill was loaded', async () => {
    fixture.detectChanges();
    control.setValue('<p>Newer</p>');
    control.disable();
    await loadQuill();
    expect([text().innerHTML, text().contentEditable]).toEqual(['<p>Newer</p>', 'false']);
  });

  it('should give HTML to the form', async () => {
    await loadQuill();
    quill().insertText(6, ' now', 'user');
    expect(control.value).toBe('<p>Loaded&nbsp;now</p>');
    expect([control.dirty, control.touched]).toEqual([true, true]);

    press('.ql-bold');
    expect(control.value).toBe('<p><strong>Loaded&nbsp;now</strong></p>');
    press('.ql-clean');
    press('.ql-list[value="bullet"]');
    expect(control.value).toBe('<ul><li>Loaded&nbsp;now</li></ul>');
  });

  it('should give null when the editor is empty', async () => {
    await loadQuill();
    quill().deleteText(0, 6, 'user');
    expect(control.value).toBeNull();
    expect(control.hasError('required')).toBeTrue();

    quill().format('align', 'center', 'user');
    expect(control.value).toBeNull();

    quill().insertEmbed(0, 'image', 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', 'user');
    expect(control.value).toContain('<img');
  });

  it('should not undo what the form wrote', async () => {
    await loadQuill();
    quill().insertText(6, '!', 'user');
    quill().history.undo();
    quill().history.undo();
    expect(text().textContent).toBe('Loaded');
  });

  it('should follow the disabled state of the form', async () => {
    await loadQuill();
    const toolbar = find('.ql-toolbar');
    expect([text().contentEditable, toolbar.inert]).toEqual(['true', false]);

    control.disable();
    fixture.detectChanges();
    expect([text().contentEditable, toolbar.inert]).toEqual(['false', true]);
    press('.ql-bold');
    expect(text().innerHTML).toBe('<p>Loaded</p>');

    control.enable();
    fixture.detectChanges();
    expect([text().contentEditable, toolbar.inert]).toEqual(['true', false]);
  });

  it('should be touched when the focus leaves the field, and not when it goes to the toolbar', async () => {
    await loadQuill();
    const leaveTo = (relatedTarget: HTMLElement) => text().dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget }));
    leaveTo(find('.ql-bold'));
    expect(control.touched).toBeFalse();
    leaveTo(find('.next'));
    expect(control.touched).toBeTrue();
  });

  it('should have the tools, the height and the styles of Quill', async () => {
    await loadQuill();
    const tools = Array.from(find('.ql-toolbar').querySelectorAll('button[class], select'), tool => tool.className.replace(/ ?ql-active/, ''));
    expect(tools).toEqual([
      'ql-header', 'ql-font', 'ql-bold', 'ql-italic', 'ql-underline', 'ql-color', 'ql-background', 'ql-list', 'ql-list', 'ql-align',
      'ql-link', 'ql-image', 'ql-code-block', 'ql-clean',
    ]);
    expect(find('.ql-container').offsetHeight).toBe(320);
    expect(getComputedStyle(text()).whiteSpace).toContain('pre-wrap');
    expect(getComputedStyle(find('.ql-tooltip')).position).toBe('absolute');
  });

  it('should not create the editor if the field is gone before Quill is loaded', async () => {
    fixture.detectChanges();
    const host = find('mc-quill-editor');
    fixture.componentInstance.shown.set(false);
    fixture.detectChanges();
    await import('quill');
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(host.querySelector('.ql-editor')).toBeNull();
  });
});
