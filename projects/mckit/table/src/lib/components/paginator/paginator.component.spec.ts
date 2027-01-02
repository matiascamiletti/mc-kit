import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCTablePageEvent } from '../../entities/table-events';
import { MCPaginator } from './paginator.component';

@Component({
  imports: [MCPaginator],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <mc-paginator [(first)]="first" [rows]="rows()" [totalRecords]="total()" (onPageChange)="events.push($event)" />`,
})
class HostComponent {
  readonly first = signal(0);
  readonly rows = signal(50);
  readonly total = signal(95);
  readonly events: MCTablePageEvent[] = [];
}

describe('MCPaginator', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const element = (selector: string): HTMLElement => fixture.nativeElement.querySelector(selector);
  const texts = (selector: string) =>
    Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll(selector)).map(({ textContent }) => textContent!.trim());
  const click = (target: HTMLElement) => {
    target.click();
    fixture.detectChanges();
  };
  const chooseRows = (rows: number) => {
    click(element('.p-select'));
    click(element(`[role="option"][aria-label="${rows}"]`));
  };
  const currentPage = () => element('[aria-current="page"]').textContent!.trim();

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should start on the first page and offer the page sizes of the table', () => {
    expect([currentPage(), element('.p-select-label').textContent]).toEqual(['1', '50']);
    click(element('.p-select'));
    expect(texts('[role="option"]')).toEqual(['5', '10', '20', '50']);
  });

  it('should go to the page that the user asks for, and tell the application', () => {
    click(element('.p-paginator-next'));
    expect(currentPage()).toBe('2');
    expect(host.events).toEqual([{ first: 50, rows: 50 }]);
    expect(host.first()).toBe(50);
  });

  it('should remember the page size that the user chooses, also when the new data has the same one as before', () => {
    chooseRows(10);
    expect(host.events).toEqual([{ first: 0, rows: 10 }]);

    host.total.set(94);
    fixture.detectChanges();
    expect(element('.p-select-label').textContent).toBe('10');
    expect(texts('.p-paginator-page')).toEqual(['1', '2', '3', '4', '5']);
  });

  it('should follow the page and the page size of the application', () => {
    host.rows.set(10);
    host.first.set(30);
    fixture.detectChanges();
    expect([currentPage(), element('.p-select-label').textContent]).toEqual(['4', '10']);
    expect(host.events).toEqual([]);
  });

  it('should have the look of the paginator of the table, without its border', () => {
    const { display, justifyContent, paddingLeft, borderBottomWidth } = getComputedStyle(element('mc-paginator > p-paginator'));
    expect([display, justifyContent, paddingLeft, borderBottomWidth]).toEqual(['flex', 'center', '14px', '0px']);

    const { width, height, borderRadius } = getComputedStyle(element('.p-paginator-page'));
    expect([width, height, borderRadius]).toEqual(['36px', '36px', '50%']);
  });

  it('should follow the theme and the CSS of the application', () => {
    element('mc-paginator').style.setProperty('--p-paginator-background', 'rgb(1, 1, 1)');
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent = '.p-paginator { padding: 3px }';
    const { backgroundColor, padding } = getComputedStyle(element('p-paginator'));
    const seen = [backgroundColor, padding];
    style.remove();
    expect(seen).toEqual(['rgb(1, 1, 1)', '3px']);
  });
});
