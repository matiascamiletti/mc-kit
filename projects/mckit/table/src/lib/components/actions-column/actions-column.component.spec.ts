import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCActionsColumn } from './actions-column.component';

describe('MCActionsColumn', () => {
  let component: MCActionsColumn;
  let fixture: ComponentFixture<MCActionsColumn>;
  const mockItem = { id: 10, name: 'Row 10' };

  const buttons = (): HTMLButtonElement[] => Array.from(fixture.nativeElement.querySelectorAll('button'));
  const names = () => buttons().map(({ ariaLabel }) => ariaLabel);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MCActionsColumn]
    }).compileComponents();

    fixture = TestBed.createComponent(MCActionsColumn);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('item', mockItem);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit onEdit and onRemove with item when clicked', () => {
    const editSpy = spyOn(component.onEdit, 'emit');
    const removeSpy = spyOn(component.onRemove, 'emit');

    component.onClickEdit();
    expect(editSpy).toHaveBeenCalledWith(mockItem);

    component.onClickRemove();
    expect(removeSpy).toHaveBeenCalledWith(mockItem);
  });

  it('should hide edit or remove buttons when hasEdit/hasRemove is false', () => {
    expect(names()).toEqual(['Edit', 'Remove']);

    fixture.componentRef.setInput('hasEdit', false);
    fixture.detectChanges();
    expect(names()).toEqual(['Remove']);

    fixture.componentRef.setInput('hasRemove', false);
    fixture.detectChanges();
    expect(names()).toEqual([]);
  });

  it('should emit when the user clicks on each button', () => {
    const emitted: unknown[] = [];
    component.onEdit.subscribe(item => emitted.push(['edit', item]));
    component.onRemove.subscribe(item => emitted.push(['remove', item]));
    buttons().forEach(button => button.click());
    expect(emitted).toEqual([['edit', mockItem], ['remove', mockItem]]);
  });

  it('should not submit the form that contains it', () => {
    expect(buttons().map(({ type }) => type)).toEqual(['button', 'button']);
  });

  it('should tell each action by its icon and its color, even without the styles of the application', () => {
    const [edit, remove] = buttons();
    expect(edit.querySelector('.pi.pi-pencil')).not.toBeNull();
    expect(remove.querySelector('.pi.pi-trash')).not.toBeNull();
    expect([edit, remove].map(button => getComputedStyle(button).color)).toEqual(['rgb(34, 197, 94)', 'rgb(239, 68, 68)']);

    const { width, height, borderTopStyle, borderTopWidth, display, marginRight } = getComputedStyle(edit);
    expect([width, height, borderTopStyle, borderTopWidth, display]).toEqual(['36px', '36px', 'solid', '1px', 'inline-flex']);
    expect(marginRight).toBe('8px');
  });

  it('should have the shared styles of the buttons, so the rule of the README for the Material presets shows their focus too', () => {
    const rule = document.head.appendChild(document.createElement('style'));
    rule.textContent = 'button.mc-button:focus-visible { background: var(--mc-button-active-background, color-mix(in srgb, var(--p-primary-color), transparent 84%)); border-color: var(--mc-button-focus-border-color, var(--mc-button-active-border-color, var(--mc-button-border-color, transparent))); }';
    fixture.nativeElement.style.setProperty('--p-button-transition-duration', '0s');
    const backgrounds = buttons().map(button => {
      button.focus({ focusVisible: true });
      return getComputedStyle(button).backgroundColor;
    });
    rule.remove();

    expect(buttons().map(({ className }) => className)).toEqual([
      'mc-button mc-button-outlined-success mc-button-icon-only mc-button-round mr-2',
      'mc-button mc-button-outlined-danger mc-button-icon-only mc-button-round'
    ]);
    expect(backgrounds).toEqual(['rgb(220, 252, 231)', 'rgb(254, 226, 226)']);
  });

  it('should have icons as big as the ones of the other buttons, hidden from screen readers', () => {
    const icons = buttons().map(button => button.firstElementChild!);

    expect(icons.map(({ className }) => className)).toEqual(['mc-button-icon pi pi-pencil', 'mc-button-icon pi pi-trash']);
    expect(icons.map(icon => [icon.getAttribute('aria-hidden'), getComputedStyle(icon).fontSize])).toEqual(Array(2).fill(['true', '14px']));
  });

  it('should follow the theme of the application', () => {
    const themed = TestBed.createComponent(MCActionsColumn);
    themed.componentRef.setInput('item', mockItem);
    themed.nativeElement.style.cssText = '--p-green-500: rgb(1, 2, 3); --p-button-outlined-danger-color: rgb(4, 5, 6)';
    themed.detectChanges();
    const colors = Array.from<Element>(themed.nativeElement.querySelectorAll('button')).map(button => getComputedStyle(button).color);
    expect(colors).toEqual(['rgb(1, 2, 3)', 'rgb(4, 5, 6)']);
  });

  it('should show the name of the action while the pointer is over its button', () => {
    const tooltip = () => document.querySelector('[role="tooltip"]')?.textContent;
    buttons().forEach(button => {
      button.dispatchEvent(new MouseEvent('mouseenter'));
      expect(tooltip()).toBe(button.ariaLabel!);
      button.dispatchEvent(new MouseEvent('mouseleave'));
      expect(tooltip()).toBeUndefined();
    });
  });
});
