import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { OdataMultiselectComponent } from './odata-multiselect.component';

describe('OdataMultiselectComponent', () => {
  let component: OdataMultiselectComponent;
  let fixture: ComponentFixture<OdataMultiselectComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OdataMultiselectComponent],
      providers: [provideNoopAnimations()]
    }).compileComponents();

    fixture = TestBed.createComponent(OdataMultiselectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should search using httpService and merge selectedItemsObjs', () => {
    const mockHttpService = {
      list: jasmine.createSpy('list').and.returnValue(
        of({ data: [{ id: 1, name: 'Team A' }, { id: 2, name: 'Team B' }] })
      )
    } as any;

    component.selectedItemsObjs = [{ id: 3, name: 'Team C' }];
    component.setHttpService(mockHttpService);
    component.search('Team');

    expect(mockHttpService.list).toHaveBeenCalled();
    expect(component.items.length).toBe(3);
  });

  it('should handle onSelect and onChangeInternal', () => {
    component.items = [
      { id: 1, name: 'Team A' },
      { id: 2, name: 'Team B' }
    ];

    component.onSelect([1]);
    expect(component.selectedItemsObjs).toEqual([{ id: 1, name: 'Team A' }]);

    component.onSelect([1, 2]);
    expect(component.selectedItemsObjs.length).toBe(2);

    component.onSelect([2]);
    expect(component.selectedItemsObjs).toEqual([{ id: 2, name: 'Team B' }]);

    const changeSpy = spyOn(component.onChange, 'emit');
    const event = { value: [2] };
    component.onChangeInternal(event);
    expect(changeSpy).toHaveBeenCalledWith(event);
  });

  it('should search in the server and tell what is chosen', () => {
    const list = jasmine.createSpy('list').and.returnValue(of({ data: [{ id: 1, name: 'Team A' }, { id: 2, name: 'Team B' }] }));
    component.setHttpService({ list } as any);
    component.search('');
    const changeSpy = spyOn(component.onChange, 'emit');
    const field: HTMLElement = fixture.nativeElement.querySelector('button[role="combobox"]');
    field.click();
    fixture.detectChanges();
    document.querySelectorAll<HTMLElement>('.mc-select-panel [role="option"]')[1].click();
    fixture.detectChanges();
    expect(changeSpy).toHaveBeenCalledOnceWith({ value: [2], itemValue: { id: 2, name: 'Team B' } });
    expect([field.textContent?.trim(), component.selectedItemsObjs]).toEqual(['Team B', [{ id: 2, name: 'Team B' }]]);

    const search = document.querySelector<HTMLInputElement>('.mc-select-panel input[type="text"]')!;
    search.value = 'Team A';
    search.dispatchEvent(new Event('input'));
    expect(list.calls.mostRecent().args[0]).toContain('Team A');
  });
});
