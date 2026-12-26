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

  it('should follow the theme of the application', () => {
    const themed = TestBed.createComponent(MCActionsColumn);
    themed.componentRef.setInput('item', mockItem);
    themed.nativeElement.style.cssText = '--p-green-500: rgb(1, 2, 3); --p-button-outlined-danger-color: rgb(4, 5, 6)';
    themed.detectChanges();
    const colors = Array.from<Element>(themed.nativeElement.querySelectorAll('button')).map(button => getComputedStyle(button).color);
    expect(colors).toEqual(['rgb(1, 2, 3)', 'rgb(4, 5, 6)']);
  });

  it('should not be reached by the classes that an application has for its own things', () => {
    const style = document.createElement('style');
    style.textContent = '.size-action, .border-edit-border, .text-edit, .border-remove-border, .text-remove, .text-icon { visibility: hidden }';
    fixture.nativeElement.append(style);
    const parts = buttons().flatMap(button => [button, button.firstElementChild!]);
    expect(parts.map(part => getComputedStyle(part).visibility)).toEqual(Array(4).fill('visible'));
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
