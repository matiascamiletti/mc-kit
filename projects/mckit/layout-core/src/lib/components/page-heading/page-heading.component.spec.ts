import { TemplateRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MCBreadcrumbItem } from '../../entities/breadcrumb-item';
import { MCPageHeadingComponent } from './page-heading.component';

/** The items of PrimeNG, which applications may still have: they have to be valid without changing them. */
interface MenuItem {
  label?: string;
  icon?: string;
  command?(event: { originalEvent?: Event; item?: MenuItem; index?: number }): void;
  tooltipOptions?: { tooltipLabel?: string | TemplateRef<void>; tooltipPosition?: 'right' | 'left' | 'top' | 'bottom'; showDelay?: number };
  [key: string]: any;
}

describe('MCPageHeadingComponent', () => {
  let component: MCPageHeadingComponent;
  let fixture: ComponentFixture<MCPageHeadingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MCPageHeadingComponent],
      providers: [provideRouter([])]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MCPageHeadingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should compute hasBreadcrumb as false when breadcrumb is undefined or empty', () => {
    expect(component.hasBreadcrumb()).toBeFalse();
    expect(fixture.nativeElement.querySelector('mc-breadcrumb')).toBeNull();

    fixture.componentRef.setInput('breadcrumb', []);
    fixture.detectChanges();
    expect(component.hasBreadcrumb()).toBeFalse();
    expect(fixture.nativeElement.querySelector('mc-breadcrumb')).toBeNull();
  });

  it('should compute hasBreadcrumb as true and render the breadcrumb when items are provided', () => {
    fixture.componentRef.setInput('breadcrumb', [{ label: 'Home' }, { label: 'Settings' }]);
    fixture.detectChanges();

    expect(component.hasBreadcrumb()).toBeTrue();
    const levels: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('mc-breadcrumb a'));
    expect(levels.map(level => level.textContent?.trim())).toEqual(['Home', 'Settings']);
  });

  it('should take the items that applications have, of PrimeNG or their own, and give them back', () => {
    interface Crumb { label: string; routerLink?: string }
    const menu: MenuItem[] = [{ label: 'One', data: 1 }];
    const crumbs: Crumb[] = [{ label: 'Two' }];
    const literal: MCBreadcrumbItem = { label: 'Three', data: 3, tooltipOptions: { tooltipLabel: 'Three', showDelay: 3 } };
    const items: MCBreadcrumbItem[] = [...menu, ...crumbs, literal];
    fixture.componentRef.setInput('breadcrumb', items);

    // The types are part of the test: without them, updating would break the build of the applications.
    const back: MenuItem[] | undefined = component.breadcrumb();
    expect(back?.map(({ label, data }) => [label, data])).toEqual([['One', 1], ['Two', undefined], ['Three', 3]]);
  });

  it('should render title and optional subtitle', () => {
    fixture.componentRef.setInput('title', 'Main Heading');
    fixture.detectChanges();

    const h1: HTMLElement = fixture.nativeElement.querySelector('h1');
    expect(h1.textContent).toBe('Main Heading');
    expect(fixture.nativeElement.querySelector('.mc-page-heading-subtitle')).toBeNull();

    fixture.componentRef.setInput('subtitle', 'Sub Heading');
    fixture.detectChanges();

    const sub: HTMLElement = fixture.nativeElement.querySelector('.mc-page-heading-subtitle');
    expect(sub).toBeTruthy();
    expect(sub.textContent).toBe('Sub Heading');
  });
});
