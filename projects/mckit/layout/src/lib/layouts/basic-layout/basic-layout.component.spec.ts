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

  describe('topbar', () => {
    const topbar = (): HTMLElement => fixture.nativeElement.querySelector('.mc-topbar');

    it('should be plain HTML, with its left, center and right sections in order', () => {
      expect(fixture.nativeElement.querySelector('p-toolbar')).toBeNull();
      expect(topbar().getAttribute('role')).toBe('toolbar');
      expect(Array.from(topbar().children).map((section) => section.className))
        .toEqual(['p-toolbar-group-start', 'p-toolbar-group-center', 'p-toolbar-group-end']);
    });

    it('should put each section in its place', () => {
      topbar().style.width = '500px';
      Array.from(topbar().children).forEach((section) => (section as HTMLElement).style.width = '100px');

      const { left: start } = topbar().getBoundingClientRect();
      const lefts = Array.from(topbar().children).map((section) => Math.round(section.getBoundingClientRect().left - start));
      expect(lefts).toEqual([0, 200, 400]);
    });

    it('should move the sections to another line when they do not fit', () => {
      topbar().style.width = '250px';
      Array.from(topbar().children).forEach((section) => (section as HTMLElement).style.cssText = 'width: 100px; height: 20px');

      const { top: start } = topbar().getBoundingClientRect();
      const tops = Array.from(topbar().children).map((section) => Math.round(section.getBoundingClientRect().top - start));
      expect(tops).toEqual([0, 0, 28]);
    });

    it('should have a readable text color in light and dark mode, and follow the theme', () => {
      fixture.nativeElement.style.colorScheme = 'light';
      expect(getComputedStyle(topbar()).color).toBe('rgb(51, 65, 85)');

      fixture.nativeElement.style.colorScheme = 'dark';
      expect(getComputedStyle(topbar()).color).toBe('rgb(255, 255, 255)');

      fixture.nativeElement.style.setProperty('--p-content-color', 'rgb(1, 2, 3)');
      expect(getComputedStyle(topbar()).color).toBe('rgb(1, 2, 3)');
    });
  });
});
