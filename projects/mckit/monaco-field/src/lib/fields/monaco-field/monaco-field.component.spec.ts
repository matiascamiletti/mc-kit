import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { UntypedFormControl } from '@angular/forms';
import { NGX_MONACO_EDITOR_CONFIG } from 'ngx-monaco-editor-v2';
import { MonacoField, MonacoFieldComponent } from './monaco-field.component';
import { MonacoFieldService } from '../../services/monaco-field.service';

describe('MonacoFieldComponent', () => {
  let component: MonacoFieldComponent;
  let fixture: ComponentFixture<MonacoFieldComponent>;
  let fieldService: MonacoFieldService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MonacoFieldComponent],
      providers: [
        { provide: NGX_MONACO_EDITOR_CONFIG, useValue: {} },
        { provide: PLATFORM_ID, useValue: 'server' },
      ],
    }).compileComponents();

    fieldService = TestBed.inject(MonacoFieldService);
    fixture = TestBed.createComponent(MonacoFieldComponent);
    component = fixture.componentInstance;

    const field = MonacoField.init({
      key: 'code',
      language: 'json',
      options: { readOnly: false },
    });
    fixture.componentRef.setInput('field', field);
    fixture.componentRef.setInput('control', new UntypedFormControl('{}'));
    fixture.detectChanges();
  });

  it('should create and compute editor options from field config', () => {
    expect(component).toBeTruthy();
    expect(component.options().language).toBe('json');
    expect(component.options().theme).toBe('mckit-theme');
  });

  it('should configure multi-line and one-line fields via MonacoField.init and MonacoField.initOneLine', () => {
    const multiField = MonacoField.init({
      key: 'script',
      language: 'javascript',
    });
    expect(multiField.key).toBe('script');
    expect(multiField.config.options.language).toBe('javascript');
    expect(multiField.config.options.theme).toBe('mckit-theme');

    const oneLineField = MonacoField.initOneLine({
      key: 'expression',
      language: 'handlebars',
      label: 'Expression',
    });
    expect(oneLineField.key).toBe('expression');
    expect(oneLineField.config.label).toBe('Expression');
    expect(oneLineField.config.class).toBe('monaco-one-line');
    expect(oneLineField.config.options.lineNumbers).toBe('off');
    expect(oneLineField.config.options.wordWrap).toBe('off');
  });

  it('should register completion provider when suggestionConfig is provided', () => {
    const disposable = { dispose: jasmine.createSpy('dispose') };
    (window as any).monaco = {
      Range: function (l1: number, c1: number, l2: number, c2: number) {
        return { l1, c1, l2, c2 };
      },
      languages: {
        CompletionItemKind: { Snippet: 1 },
        CompletionItemInsertTextRule: { InsertAsSnippet: 4 },
        registerCompletionItemProvider: jasmine
          .createSpy('registerCompletionItemProvider')
          .and.returnValue(disposable),
      },
      editor: {
        defineTheme: jasmine.createSpy('defineTheme'),
        setTheme: jasmine.createSpy('setTheme'),
      },
    };

    const fieldWithSuggestions = MonacoField.init({
      key: 'template',
      language: 'html',
      suggestions: {
        trigger: '{',
        labelConfig: '{{__VAR__}}',
        insertText: '{{__VAR__}}',
        suggestions: [{ title: 'username', detail: 'User name' }],
      },
    });
    fixture.componentRef.setInput('field', fieldWithSuggestions);
    fixture.detectChanges();

    component.onInitEditor({});

    expect((window as any).monaco.editor.defineTheme).toHaveBeenCalled();
    expect((window as any).monaco.editor.setTheme).toHaveBeenCalledWith('mckit-theme');
    expect((window as any).monaco.languages.registerCompletionItemProvider).toHaveBeenCalled();
    expect(fieldService.completionProviders).toContain(disposable);
  });

  it('should give its label the look of the ones of the other fields, and follow the theme', () => {
    const page: HTMLElement = fixture.nativeElement;
    // The editor only shows in the browser, and here it is not loaded: the label is enough.
    const box = page.appendChild(document.createElement('div'));
    const label = box.appendChild(document.createElement('label'));
    const scope = Array.from(document.querySelectorAll('style')).map((style) => /\.mc-monaco-field\[(_ngcontent[^\]]+)\]/.exec(style.textContent!)?.[1]).find(Boolean)!;
    box.className = 'mc-monaco-field';
    [box, label].forEach((element) => element.setAttribute(scope, ''));
    const look = (): string[] => {
      const { color, fontSize, fontWeight, lineHeight } = getComputedStyle(label);
      return [color, fontSize, fontWeight, lineHeight];
    };

    page.style.cssText = 'color-scheme: light; --p-iftalabel-transition-duration: 0s;';
    expect(look()).toEqual(['rgb(100, 116, 139)', '10px', '400', '10px']);
    page.style.colorScheme = 'dark';
    expect(look()).toEqual(['rgb(161, 161, 170)', '10px', '400', '10px']);

    page.style.cssText += '--p-form-field-float-label-color: rgb(1, 1, 1); --p-iftalabel-font-size: 12px;';
    expect(look()).toEqual(['rgb(1, 1, 1)', '12px', '400', '12px']);
  });

  it('should give its box the look of a select without the theme, and follow the theme', () => {
    const page: HTMLElement = fixture.nativeElement;
    const box = page.appendChild(document.createElement('div'));
    const scope = Array.from(document.querySelectorAll('style')).map((style) => /\.mc-monaco-field\[(_ngcontent[^\]]+)\]/.exec(style.textContent!)?.[1]).find(Boolean)!;
    box.className = 'mc-monaco-field';
    box.setAttribute(scope, '');
    const look = (): string[] => {
      const { borderTopColor, borderTopLeftRadius, backgroundColor } = getComputedStyle(box);
      return [borderTopColor, borderTopLeftRadius, backgroundColor];
    };

    page.style.colorScheme = 'light';
    expect(look()).toEqual(['rgb(203, 213, 225)', '6px', 'rgb(255, 255, 255)']);
    page.style.colorScheme = 'dark';
    expect(look()).toEqual(['rgb(82, 82, 91)', '6px', 'rgb(9, 9, 11)']);

    page.style.cssText += '--p-form-field-border-color: rgb(1, 1, 1); --p-select-border-radius: 2px; --p-select-background: rgb(2, 2, 2);';
    expect(look()).toEqual(['rgb(1, 1, 1)', '2px', 'rgb(2, 2, 2)']);
  });

  it('should build theme colors as hex values, with default ones, and skip tokens that cannot be resolved', () => {
    const root = document.documentElement;
    const names = ['color-scheme', '--p-form-field-color', '--p-form-field-background', '--p-select-background'];
    const colors = (...values: string[]) => {
      names.forEach((name, index) => root.style.setProperty(name, values[index] ?? ''));
      return component.getThemeColors();
    };

    try {
      expect(colors('light')).toEqual({ 'editor.foreground': '#334155', 'editor.background': '#ffffff' });
      expect(colors('dark')).toEqual({ 'editor.foreground': '#ffffff', 'editor.background': '#09090b' });
      expect(colors('light', 'light-dark(light-dark(#334155, #3f3f46), #ffffff)', '#111111')).toEqual({ 'editor.foreground': '#334155', 'editor.background': '#111111' });
      expect(colors('light', '#222222', '#111111', '#333333')).toEqual({ 'editor.foreground': '#222222', 'editor.background': '#333333' });
      expect(colors('light', '#222222', '', 'oklch(0.7 0.1 200)')).toEqual({ 'editor.foreground': '#222222' });
    } finally {
      names.forEach((name) => root.style.removeProperty(name));
    }
  });
});
