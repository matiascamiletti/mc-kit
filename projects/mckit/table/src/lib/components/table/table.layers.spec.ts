import { AfterViewInit, Component, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MCTable } from './table.component';

const COLUMNS = [{ field: 'id', title: 'ID' }];
const RESPONSE = { data: [{ id: 1 }], total: 1, per_page: 10 };
const OVERRIDE = '.p-datatable-thead > tr > th { color: rgb(1, 2, 3) }';

@Component({ imports: [MCTable], template: '<mc-table [columns]="columns" [response]="response" />' })
class App implements AfterViewInit {
  readonly columns = COLUMNS;
  readonly response = RESPONSE;
  readonly rendered = output<void>();
  ngAfterViewInit() { this.rendered.emit(); }
}

describe('MCTable in applications with CSS layers', () => {
  let styles: HTMLStyleElement[];

  const addStyle = (css: string, primengId?: string) => {
    const style = document.createElement('style');
    style.textContent = css;
    if (primengId) style.dataset['primengStyleId'] = primengId;
    styles = [...styles, document.head.appendChild(style)];
  };
  const addTheme = (layer: string) => addStyle(`@layer ${layer}{:root{--p-example:1}}`, 'semantic-variables');
  const createTable = (): ComponentFixture<MCTable> => {
    const fixture = TestBed.createComponent(MCTable);
    fixture.componentRef.setInput('columns', COLUMNS);
    fixture.componentRef.setInput('response', RESPONSE);
    return fixture;
  };
  const headerStyle = (fixture: ComponentFixture<unknown>) => getComputedStyle(fixture.nativeElement.querySelector('th'));
  const variant = (fixture: ComponentFixture<unknown>) => fixture.nativeElement.querySelector('p-table').dataset.mcTable;

  beforeEach(() => { styles = []; });
  afterEach(() => styles.forEach(style => style.remove()));

  [['primeng', 'overrides'], ['ui', 'overrides'], ['app.primeng', 'app.overrides']].forEach(([layer, later]) => {
    it(`should win over the layers before "${layer}" and lose against the ones after it`, () => {
      addStyle(`@layer reset, ${layer}, ${later}; @layer reset { th { padding: 0 } } @layer ${later} { ${OVERRIDE} }`);
      addTheme(layer);
      const fixture = createTable();
      fixture.detectChanges();
      expect(headerStyle(fixture).color).toBe('rgb(1, 2, 3)');
      expect(headerStyle(fixture).paddingLeft).not.toBe('0px');
    });
  });

  it('should win over every layer when the theme is not in one', () => {
    addStyle(`@layer overrides { ${OVERRIDE} }`);
    addStyle(':root{--p-example:1}', 'semantic-variables');
    const fixture = createTable();
    fixture.detectChanges();
    expect(headerStyle(fixture).color).not.toBe('rgb(1, 2, 3)');
  });

  it('should follow a theme added while the page is being rendered, without waiting for another change', () => {
    const fixture = TestBed.createComponent(App);
    fixture.componentInstance.rendered.subscribe(() => addTheme('ui'));
    fixture.autoDetectChanges();
    expect(variant(fixture)).toBe('layered');
  });

  it('should follow a theme added later on', () => {
    const fixture = createTable();
    fixture.detectChanges();
    expect(variant(fixture)).toBe('');
    addTheme('ui');
    fixture.changeDetectorRef.detectChanges();
    expect(variant(fixture)).toBe('layered');
  });
});
