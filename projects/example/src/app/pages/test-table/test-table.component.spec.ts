import { ComponentFixture, TestBed } from '@angular/core/testing';

import { of } from 'rxjs';
import { TestTableService } from './test-table.service';
import { TestTableComponent } from './test-table.component';

describe('TestTableComponent', () => {
  let component: TestTableComponent;
  let fixture: ComponentFixture<TestTableComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestTableComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TestTableComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('with products', () => {
    const element = () => fixture.nativeElement as HTMLElement;
    const click = (selector: string) => {
      element().querySelector<HTMLElement>(selector)!.click();
      fixture.detectChanges();
    };
    const lastQuery = () => list.calls.mostRecent().args[0];
    let list: jasmine.Spy;

    beforeEach(() => {
      const product = { id: 1, name: 'Tea', description: 'Green', price: 5, category: 'Food', stock: 30, rating: 4, createdAt: new Date() };
      list = spyOn(TestBed.inject(TestTableService), 'list').and.returnValue(of({ data: [product], total: 30 } as any));
      component.loadItems();
      fixture.detectChanges();
    });

    it('should show the category and the stock as tags', () => {
      const tags = Array.from(element().querySelectorAll('tbody td span.font-bold'));
      expect(tags.map(tag => tag.textContent)).toEqual(['Food', '30']);
      expect(tags[0]).toHaveClass('bg-orange-100');
      expect(tags[1]).toHaveClass('bg-red-100');
    });

    it('should ask for the page that the user chooses', () => {
      click('.p-paginator-next');
      expect(lastQuery()).toContain('$top=10&$skip=10');
      expect(element().textContent).toContain('Showing 11 to 20 of 30 entries');
    });

    it('should go back to the first page when sorting', () => {
      click('.p-paginator-next');
      click('th');
      expect(lastQuery()).toContain('$orderby=id asc');
      expect(lastQuery()).not.toContain('$skip');
      expect(element().querySelector('[aria-current]')?.textContent?.trim()).toBe('1');
    });

    it('should go back to the first page when filtering', () => {
      click('.p-paginator-next');
      component.onFilter([]);
      fixture.detectChanges();
      expect(element().querySelector('[aria-current]')?.textContent?.trim()).toBe('1');
    });

    it('should say when there are no products', () => {
      list.and.returnValue(of({ data: [], total: 0 } as any));
      component.loadItems();
      fixture.detectChanges();
      expect(element().textContent).toContain('No products found');
      expect(element().textContent).toContain('Showing 0 to 0 of 0 entries');
    });
  });
});
