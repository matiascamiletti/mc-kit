import { ChangeDetectionStrategy, Component, inject, InjectionToken, OnDestroy, OnInit } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCDialogConfig } from '../entities/mc-dialog-config';
import { MCDialogRef } from '../entities/mc-dialog-ref';
import { MCDialogService } from './mc-dialog.service';

const OWNER = new InjectionToken<string>('owner');
const log: string[] = [];

@Component({
  template: '<input class="name"><p class="text">{{ text }}</p>',
  // Like the components of most applications, which do not tell Angular what changed.
  changeDetection: ChangeDetectionStrategy.Eager,
})
class TestContentComponent implements OnInit, OnDestroy {
  readonly dialogRef = inject(MCDialogRef);
  readonly data = inject(MCDialogService).getInstance(this.dialogRef)?.data;
  readonly config = inject(MCDialogConfig);
  readonly owner = inject(OWNER, { optional: true });
  text = this.data?.text;

  ngOnInit(): void {
    log.push('init');
    if (this.data?.closeAtOnce) this.dialogRef.close();
  }

  ngOnDestroy(): void {
    log.push('destroy');
  }
}

@Component({
  template: '<button type="button" class="save" (click)="dialogRef.close(text)">{{ text }}</button>',
  changeDetection: ChangeDetectionStrategy.Eager,
})
class TestFooterComponent {
  readonly dialogRef = inject<MCDialogRef<TestContentComponent>>(MCDialogRef);
  private content?: TestContentComponent;

  constructor() {
    this.dialogRef.onChildComponentLoaded.subscribe(content => this.content = content);
  }

  get text(): string {
    return `Save ${this.content?.text}`;
  }
}

@Component({ template: '', providers: [MCDialogService, { provide: OWNER, useValue: 'page' }] })
class TestPageComponent {
  readonly dialogs = inject(MCDialogService);
}

describe('MCDialogService', () => {
  let service: MCDialogService;
  let refs: MCDialogRef[];

  const outlets = () => document.querySelectorAll('mc-dialog-outlet').length;
  const panels = () => Array.from(document.querySelectorAll<HTMLElement>('body > .mc-dialog-mask > .mc-dialog'));
  const find = (selector: string) => panels().at(-1)!.querySelector<HTMLElement>(selector)!;
  const open = (config?: MCDialogConfig, dialogs = service) => {
    const dialogRef = dialogs.open(TestContentComponent, config);
    refs.push(dialogRef);
    TestBed.tick();
    return dialogRef;
  };
  const result = (dialogRef: MCDialogRef) => {
    const results: unknown[] = [];
    dialogRef.onClose.subscribe({ next: value => results.push(value), complete: () => results.push('complete') });
    return results;
  };

  const setUp = (animationsEnabled = false) => {
    TestBed.configureTestingModule({ animationsEnabled });
    service = TestBed.inject(MCDialogService);
  };
  // What is measured does not wait for the dialog to open.
  const still = document.createElement('style');
  still.textContent = '.mc-dialog.mc-dialog:not(.mc-dialog-leave > *) { animation: none !important; }';

  beforeEach(() => {
    log.length = 0;
    refs = [];
    document.head.append(still);
  });

  afterEach(() => {
    refs.forEach(dialogRef => dialogRef.close());
    TestBed.tick();
    still.remove();
  });

  it('should open the component in a dialog, with its title and its data', () => {
    setUp();
    const dialogRef = open({ header: 'Edit', data: { text: 'Hello' }, closable: true });
    expect(panels().length).toBe(1);
    expect(find('.mc-dialog-title').textContent).toBe('Edit');
    expect(find('.text').textContent).toBe('Hello');
    expect(document.activeElement).toBe(find('.name'));
    expect(service.getInstance(dialogRef)?.data).toEqual({ text: 'Hello' });
  });

  it('should give its configuration to the component', () => {
    setUp();
    const config: MCDialogConfig = { data: { text: 'Hello' } };
    let content!: TestContentComponent;
    open(config).onChildComponentLoaded.subscribe(component => content = component);
    expect(content.config).toBe(config);
  });

  it('should give the component before its ngOnInit, and also to who asks for it later', () => {
    setUp();
    const dialogRef = service.open(TestContentComponent);
    refs.push(dialogRef);
    dialogRef.onChildComponentLoaded.subscribe(() => log.push('loaded'));
    expect(log).toEqual([]);
    TestBed.tick();
    dialogRef.onChildComponentLoaded.subscribe(() => log.push('late'));
    expect(log).toEqual(['loaded', 'init', 'late']);
  });

  it('should give the result, once, and take the dialog away', () => {
    setUp();
    const dialogRef = open({ data: { text: 'Hello' } });
    const results = result(dialogRef);
    dialogRef.close('saved');
    dialogRef.close('again');
    TestBed.tick();
    expect(results).toEqual(['saved', 'complete']);
    expect(log).toEqual(['init', 'destroy']);
    expect([panels().length, outlets(), document.body.style.overflow]).toEqual([0, 0, '']);
    expect(service.getInstance(dialogRef)).toBeUndefined();
  });

  it('should close without a result with its button, Escape or a click outside', () => {
    setUp();
    const ways: (() => void)[] = [
      () => find('[aria-label="Close"]').click(),
      () => find('.name').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })),
      () => panels()[0].parentElement!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })),
    ];
    for (const close of ways) {
      const results = result(open({ closable: true, dismissableMask: true }));
      close();
      TestBed.tick();
      expect(results).toEqual([undefined, 'complete']);
      expect(outlets()).toBe(0);
    }
  });

  it('should not let the user close it unless it is asked to', () => {
    setUp();
    open({ header: 'Edit', dismissableMask: true });
    expect(find('[aria-label="Close"]')).toBeNull();
    panels()[0].parentElement!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    TestBed.tick();
    expect(panels().length).toBe(1);
  });

  it('should have the component of the footer, which knows the one inside and can close the dialog', () => {
    setUp();
    const results = result(open({ data: { text: 'Ana' }, templates: { footer: TestFooterComponent } }));
    expect(find('.mc-dialog-footer').textContent).toBe('Save Ana');
    find('.save').click();
    TestBed.tick();
    expect(results).toEqual(['Save Ana', 'complete']);
    expect(outlets()).toBe(0);
  });

  it('should not have a footer without its component', () => {
    setUp();
    open();
    expect(find('.mc-dialog-footer')).toBeNull();
  });

  it('should check components that are not OnPush, inside and in the footer', () => {
    setUp();
    const dialogRef = service.open(TestContentComponent, { data: { text: 'Before' }, templates: { footer: TestFooterComponent } });
    refs.push(dialogRef);
    let content!: TestContentComponent;
    dialogRef.onChildComponentLoaded.subscribe(component => content = component);
    TestBed.tick();
    content.text = 'After';
    TestBed.tick();
    expect([find('.text').textContent, find('.save').textContent]).toEqual(['After', 'Save After']);
  });

  it('should have the place, the width, the styles and the classes that it is given', () => {
    setUp();
    open({ position: 'right', width: '320px', styleClass: 'mine other', style: { margin: '0px !important', 'max-height': '100%', width: '10px' } });
    const [panel] = panels();
    expect(panel.parentElement!.dataset['position']).toBe('right');
    expect(panel.className).toContain('mc-dialog');
    expect(panel.matches('.mine.other')).toBeTrue();
    expect([panel.style.width, panel.style.margin, panel.style.getPropertyPriority('margin'), panel.style.maxHeight]).toEqual(['320px', '0px', 'important', '100%']);
  });

  it('should open over the dialogs that are already open, and close one at a time', () => {
    setUp();
    const first = open({ header: 'First', closable: true });
    const second = open({ header: 'Second', closable: true });
    expect(document.elementFromPoint(innerWidth / 2, innerHeight / 2)!.closest('.mc-dialog')).toBe(panels()[1]);
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    TestBed.tick();
    expect([service.getInstance(first), service.getInstance(second)].map(Boolean)).toEqual([true, false]);
    expect(document.activeElement).toBe(find('.name'));
  });

  it('should go away when the component closes it while it starts', () => {
    setUp();
    open({ data: { closeAtOnce: true } });
    expect(log).toEqual(['init', 'destroy']);
    expect([panels().length, outlets(), document.body.style.overflow]).toEqual([0, 0, '']);
  });

  it('should go away when it is closed before it is seen', () => {
    setUp();
    const dialogRef = service.open(TestContentComponent);
    dialogRef.close();
    TestBed.tick();
    expect([panels().length, outlets()]).toEqual([0, 0]);
  });

  it('should keep the component until the animation that takes it away ends', async () => {
    setUp(true);
    const dialogRef = open();
    const [panel] = panels();
    dialogRef.close();
    TestBed.tick();
    expect(log).toEqual(['init']);
    expect(panel.isConnected).toBeTrue();
    for (let i = 0; i < 100 && outlets(); i++) await new Promise(resolve => setTimeout(resolve, 20));
    expect(log).toEqual(['init', 'destroy']);
    expect([panel.isConnected, outlets()]).toEqual([false, 0]);
  });

  it('should let the component inject what the one that provides the service has', () => {
    setUp();
    const page: ComponentFixture<TestPageComponent> = TestBed.createComponent(TestPageComponent);
    let content!: TestContentComponent;
    open({ data: { text: 'Hello' } }, page.componentInstance.dialogs).onChildComponentLoaded.subscribe(component => content = component);
    expect([content.owner, content.text]).toEqual(['page', 'Hello']);
  });
});
