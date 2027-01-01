import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideMonacoEditor } from 'ngx-monaco-editor-v2';

import { FormPageComponent } from './form-page.component';

// A loader that does nothing: these tests do not need the files of the Monaco editor.
// The package remembers it, so the editor stays unloaded in all the tests of the run.
const monacoRequire = Object.assign(() => {}, { config: () => {} });

describe('FormPageComponent', () => {
  let component: FormPageComponent;
  let fixture: ComponentFixture<FormPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormPageComponent],
      providers: [provideMonacoEditor({ monacoRequire })]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FormPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
