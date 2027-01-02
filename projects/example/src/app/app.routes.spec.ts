import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { MCAxisLayoutComponent } from '../../../mckit/layout-axis/src/public-api';
import { routes } from './app.routes';

describe('routes', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter(routes)] }));

  it('should open the dashboard in the Axis layout by default', async () => {
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/', MCAxisLayoutComponent);

    expect(TestBed.inject(Router).url).toBe('/dashboard');
    expect(harness.routeNativeElement?.querySelector('app-dashboard-page')).not.toBeNull();
  });

  it('should only have the Axis layout', () => {
    expect(routes.filter((route) => route.children).map((route) => route.component)).toEqual([MCAxisLayoutComponent]);
  });
});
