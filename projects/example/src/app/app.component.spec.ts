import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MC_AUTH_CONFIG } from '@mckit/auth';
import { MCFooterService, MCSidebarService, MCTopbarService } from '../../../mckit/layout-core/src/public-api';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  let fixture: ComponentFixture<AppComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([]),
        { provide: MC_AUTH_CONFIG, useValue: { baseUrl: 'https://api.example.com' } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AppComponent);
  });

  it('should create the app', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should fill the sidebar, the topbar and the footer', fakeAsync(() => {
    fixture.detectChanges();

    const topbar = TestBed.inject(MCTopbarService);
    expect(TestBed.inject(MCSidebarService).getComponents().length).toBeGreaterThan(0);
    expect(topbar.getComponentsInLeft().length).toBeGreaterThan(0);
    expect(topbar.getComponentsInRight().length).toBeGreaterThan(0);
    expect(TestBed.inject(MCFooterService).getComponents().length).toBeGreaterThan(0);
  }));

  it('should show the spinner for the first three seconds', fakeAsync(() => {
    const spinner = () => (fixture.nativeElement as HTMLElement).querySelector('mc-spinner');

    fixture.detectChanges();
    tick(2999);
    fixture.detectChanges();
    expect(spinner()).not.toBeNull();

    tick(1);
    fixture.detectChanges();
    expect(spinner()).toBeNull();
  }));
});
