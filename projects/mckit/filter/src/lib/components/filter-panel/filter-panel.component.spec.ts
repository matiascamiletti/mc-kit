import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { StorageMap } from '@ngx-pwa/local-storage';
import { of } from 'rxjs';
import { MCFilterPanelComponent } from './filter-panel.component';
import { MCFilter } from '../../entities/filter';
import { MCResultFilter } from '../../entities/result';
import { MCFilterTypePanel } from '../../entities/type-panel';

describe('MCFilterPanelComponent', () => {
  let component: MCFilterPanelComponent;
  let fixture: ComponentFixture<MCFilterPanelComponent>;

  beforeEach(async () => {
    const storageSpy = jasmine.createSpyObj('StorageMap', ['get', 'set', 'delete']);
    storageSpy.get.and.returnValue(of(undefined));
    storageSpy.set.and.returnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [MCFilterPanelComponent],
      providers: [
        provideNoopAnimations(),
        { provide: StorageMap, useValue: storageSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MCFilterPanelComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('config', {
      filters: [MCFilter.text({ title: 'Name', key: 'name' })]
    });
    fixture.detectChanges();
  });

  it('should create and initialize storage with ADVANCED panel when no quick filters', () => {
    expect(component).toBeTruthy();
    expect(component.filterStorage()).toBeDefined();
    expect(component.typePanel()).toBe(MCFilterTypePanel.ADVANCED);
  });

  it('should set BASIC panel when quick filters are present', () => {
    fixture.componentRef.setInput('config', {
      filters: [MCFilter.textQuickFilter({ title: 'Quick', key: 'q', options: [] })]
    });
    component.initStorage();
    expect(component.typePanel()).toBe(MCFilterTypePanel.BASIC);
  });

  it('should emit changes and close dialog or popover based on isMobile', () => {
    const changeSpy = spyOn(component.onChange, 'emit');
    const hideSpy = spyOn(component.overlayPanel(), 'hide');

    component.isMobile.set(false);
    component.emitChanges();
    expect(changeSpy).toHaveBeenCalled();
    expect(hideSpy).toHaveBeenCalled();

    component.isMobile.set(true);
    component.dialogVisible.set(true);
    component.emitChanges();
    expect(component.dialogVisible()).toBeFalse();
  });

  it('should toggle dialog on mobile and overlayPanel on desktop', () => {
    const toggleSpy = spyOn(component.overlayPanel(), 'toggle');

    component.isMobile.set(true);
    component.toggle(new Event('click'));
    expect(component.dialogVisible()).toBeTrue();

    component.isMobile.set(false);
    const ev = new Event('click');
    component.toggle(ev);
    expect(toggleSpy).toHaveBeenCalledWith(ev);
  });

  it('should stay open while an option is chosen in a list that goes in the body', async () => {
    const popover = () => document.querySelector('body > .mc-popover');
    const button = fixture.nativeElement.appendChild(document.createElement('button')) as HTMLButtonElement;
    button.addEventListener('click', event => component.toggle(event));
    const click = async (element: HTMLElement) => {
      element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      element.click();
      fixture.detectChanges();
      // The list goes to the body when it starts to open.
      await new Promise(resolve => setTimeout(resolve, 50));
      fixture.detectChanges();
    };
    component.isMobile.set(false);
    component.filterStorage()?.addResult(new MCResultFilter());
    await click(button);
    await click(popover()!.querySelector<HTMLElement>('.filter .mc-select')!);
    const option = document.querySelector<HTMLElement>('.mc-select-option')!;
    expect(popover()!.contains(option)).toBeFalse();
    await click(option);
    expect(component.filterStorage()?.getResults()[0].filter?.key).toBe('name');
    expect(popover()).not.toBeNull();
    await click(document.body);
    expect(popover()).toBeNull();
  });

  it('should show the filters in a dialog on mobile, and give the focus back to the button', () => {
    const dialog = () => document.querySelector('body > .mc-dialog-mask > [role="dialog"]');
    const button = fixture.nativeElement.appendChild(document.createElement('button')) as HTMLButtonElement;
    button.addEventListener('click', event => component.toggle(event));
    component.isMobile.set(true);
    button.click();
    fixture.detectChanges();
    expect(dialog()!.getAttribute('aria-label')).toBe('Filters');
    expect(dialog()!.contains(document.activeElement)).toBeTrue();
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(component.dialogVisible()).toBeFalse();
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('should handle window resize', () => {
    const checkSpy = spyOn(component, 'checkScreenSize').and.callThrough();
    component.onResize(new Event('resize'));
    expect(checkSpy).toHaveBeenCalled();
  });
});
