import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCTablePageEvent } from '../../entities/table-events';
import { TablePaginator } from './paginator.component';

describe('TablePaginator', () => {
  let fixture: ComponentFixture<TablePaginator>;
  let emitted: MCTablePageEvent[];

  const button = (name: string) => fixture.nativeElement.querySelector(`.p-paginator-${name}`) as HTMLButtonElement;
  const pages = () => Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('.p-paginator-page'));
  const setInputs = (inputs: Record<string, unknown>) => {
    Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(TablePaginator);
    emitted = [];
    fixture.componentInstance.pageChange.subscribe(event => emitted.push(event));
    setInputs({ first: 0, rows: 10, total: 95, rowsPerPageOptions: [5, 10, 20, 50] });
  });

  it('should print the links around the current page', () => {
    setInputs({ first: 40 });
    expect(pages().map(page => page.textContent!.trim())).toEqual(['3', '4', '5', '6', '7']);
    expect(pages()[2].getAttribute('aria-current')).toBe('page');
    expect(pages()[2].classList).toContain('p-paginator-page-selected');
  });

  it('should ask for the first, previous, next, last and chosen pages', () => {
    setInputs({ first: 40 });
    ['first', 'prev', 'next', 'last'].forEach(name => button(name).click());
    pages()[4].click();
    expect(emitted.map(event => event.first)).toEqual([0, 30, 50, 90, 60]);
    expect(emitted.every(event => event.rows === 10)).toBeTrue();
  });

  it('should mark the clicks on its buttons as handled', () => {
    setInputs({ first: 40 });
    const clicks = [button('first'), button('prev'), pages()[0], button('next'), button('last')].map(element => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      element.dispatchEvent(event);
      return event.defaultPrevented;
    });
    expect(clicks).toEqual([true, true, true, true, true]);
  });

  it('should disable what is not reachable', () => {
    button('first').click();
    expect(emitted).toEqual([]);
    expect(button('first').classList).toContain('p-disabled');
    expect(button('prev').disabled).toBeTrue();
    setInputs({ first: 90 });
    expect([button('next').disabled, button('last').disabled]).toEqual([true, true]);
    setInputs({ first: 0, total: 0 });
    expect([button('prev'), button('next'), button('last')].every(b => b.disabled)).toBeTrue();
    expect(pages()).toEqual([]);
    expect(fixture.nativeElement.querySelector('.p-select').classList).toContain('p-disabled');
  });

  it('should keep the first record visible when the page size changes', () => {
    setInputs({ first: 30 });
    fixture.nativeElement.querySelector('.p-select').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelectorAll('[role="option"]')[2].click();
    expect(emitted).toEqual([{ first: 20, rows: 20 }]);
  });

  it('should go back one page when the current one disappears', async () => {
    setInputs({ first: 90 });
    setInputs({ total: 90 });
    expect(emitted).toEqual([]);
    await Promise.resolve();
    expect(emitted).toEqual([{ first: 80, rows: 10 }]);
  });
});
