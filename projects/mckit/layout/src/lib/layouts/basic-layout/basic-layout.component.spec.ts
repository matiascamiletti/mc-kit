import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MCSidebarService } from '@mckit/layout-core';
import { BasicLayout } from './basic-layout.component';

describe('BasicLayout', () => {
  let component: BasicLayout;
  let fixture: ComponentFixture<BasicLayout>;
  let sidebarService: MCSidebarService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BasicLayout],
      providers: [provideRouter([])]
    })
    .compileComponents();

    sidebarService = TestBed.inject(MCSidebarService);
    sidebarService.isOpen.set(true);

    fixture = TestBed.createComponent(BasicLayout);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show sidebar when isOpen is true and hide when false', () => {
    sidebarService.isOpen.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.sidebar')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.content').classList.contains('content-without-sidebar')).toBeFalse();

    sidebarService.isOpen.set(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.sidebar')).toBeNull();
    expect(fixture.nativeElement.querySelector('.content').classList.contains('content-without-sidebar')).toBeTrue();
  });

  it('should close sidebar when window width is less than 768 on resize', () => {
    sidebarService.isOpen.set(true);
    spyOnProperty(window, 'innerWidth', 'get').and.returnValue(500);

    component.onResize(new Event('resize'));
    expect(sidebarService.isOpen()).toBeFalse();
  });

  describe('sidebar colors', () => {
    const sidebarStyles = () => {
      const { backgroundColor, boxShadow } = getComputedStyle(fixture.nativeElement.querySelector('.sidebar'));
      return [backgroundColor, boxShadow];
    };

    it('should be white with a light shadow in light mode', () => {
      fixture.nativeElement.style.colorScheme = 'light';
      expect(sidebarStyles()).toEqual(['rgb(255, 255, 255)', 'rgb(217, 221, 252) 0px 4px 50px 0px']);
    });

    it('should be dark with a dark shadow in dark mode', () => {
      fixture.nativeElement.style.colorScheme = 'dark';
      expect(sidebarStyles()).toEqual(['rgb(24, 24, 27)', 'rgba(0, 0, 0, 0.5) 0px 4px 50px 0px']);
    });

    it('should follow the theme of the application', () => {
      fixture.nativeElement.style.setProperty('--p-content-background', 'rgb(1, 2, 3)');
      expect(sidebarStyles()[0]).toBe('rgb(1, 2, 3)');
    });
  });
});
