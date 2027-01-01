import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MCBreadcrumbComponent, MCBreadcrumbItem } from '@mckit/layout-core';
import { MCSimplePage } from './simple-page.component';

@Component({
  imports: [MCSimplePage, MCBreadcrumbComponent],
  template: '<mc-simple-page [breadcrumb]="items"><mc-breadcrumb [items]="items" /></mc-simple-page>'
})
class PageWithTwoBreadcrumbs {
  readonly items: MCBreadcrumbItem[] = [{ label: 'Home' }];
}

describe('MCSimplePage', () => {
  let component: MCSimplePage;
  let fixture: ComponentFixture<MCSimplePage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MCSimplePage],
      providers: [provideRouter([])]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MCSimplePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should conditionally render breadcrumb, title, and subtitle', () => {
    expect(fixture.nativeElement.querySelector('mc-breadcrumb')).toBeNull();
    expect(fixture.nativeElement.querySelector('h1')).toBeNull();
    expect(fixture.nativeElement.querySelector('.subtitle-mc-simple-page')).toBeNull();

    component.breadcrumb = [{ label: 'Home' }, { label: 'Users' }];
    component.title = 'Simple Page Title';
    component.subtitle = 'Simple Page Subtitle';
    fixture.detectChanges();

    const levels: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('mc-breadcrumb a'));
    expect(levels.map(level => level.textContent?.trim())).toEqual(['Home', 'Users']);
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toBe('Simple Page Title');
    expect(fixture.nativeElement.querySelector('.subtitle-mc-simple-page')?.textContent).toBe('Simple Page Subtitle');
  });

  it('should show its heading and its content in the card of MC Kit', () => {
    const page = TestBed.createComponent(PageWithTwoBreadcrumbs);
    page.detectChanges();
    const el: HTMLElement = page.nativeElement;

    expect(el.querySelector('p-card')).toBeNull();
    expect(el.querySelectorAll('.mc-card .mc-card-content mc-breadcrumb').length).toBe(2);
  });

  describe('space around the breadcrumb', () => {
    /** The one of the page and then the one of its content. */
    const paddings = (): string[] => {
      const page = TestBed.createComponent(PageWithTwoBreadcrumbs);
      page.detectChanges();
      const bars: HTMLElement[] = Array.from(page.nativeElement.querySelectorAll('nav'));
      return bars.map(bar => getComputedStyle(bar).padding);
    };

    it('should be the same in the breadcrumbs of its content', () => {
      expect(paddings()).toEqual(['5px 0px 10px', '5px 0px 10px']);
    });

    it('should change with the CSS of the application in its content, but not in the page', () => {
      const style = document.head.appendChild(document.createElement('style'));
      style.textContent = 'mc-breadcrumb { --p-breadcrumb-padding: 1px }';
      const [own, inside] = paddings();
      style.remove();
      expect(own).toBe('5px 0px 10px');
      expect(inside).toBe('1px');
    });
  });
});
