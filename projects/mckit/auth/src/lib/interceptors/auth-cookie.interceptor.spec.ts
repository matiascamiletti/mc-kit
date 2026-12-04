import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, HttpHeaders, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { EMPTY, of, throwError } from 'rxjs';
import { authCookieInterceptor } from './auth-cookie.interceptor';
import { MC_AUTH_CONFIG, MC_AUTH_SKIP_INTERCEPTOR } from '../entities/mc-auth-config';
import { MCAuthenticationService } from '../services/authentication.service';
import { MCUser } from '../entities/mc-user';

describe('authCookieInterceptor', () => {
  let authServiceSpy: jasmine.SpyObj<MCAuthenticationService>;

  const interceptor: HttpInterceptorFn = (req, next) =>
    TestBed.runInInjectionContext(() => authCookieInterceptor(req, next));

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj('MCAuthenticationService', ['getUser', 'removeUser']);
    authServiceSpy.getUser.and.returnValue(of(undefined));
    authServiceSpy.removeUser.and.returnValue(EMPTY);

    TestBed.configureTestingModule({
      providers: [
        { provide: MC_AUTH_CONFIG, useValue: { baseUrl: 'https://api.example.com' } },
        { provide: MCAuthenticationService, useValue: authServiceSpy }
      ]
    });
  });

  it('should be created', () => {
    expect(interceptor).toBeTruthy();
  });

  it('should add withCredentials=true for requests matching baseUrl', (done) => {
    const req = new HttpRequest('GET', 'https://api.example.com/data');
    interceptor(req, (clonedReq) => {
      expect(clonedReq.withCredentials).toBeTrue();
      return of(new HttpResponse({ status: 200 }));
    }).subscribe(() => {
      done();
    });
  });

  it('should not add withCredentials for external requests', (done) => {
    const req = new HttpRequest('GET', 'https://other.domain.com/data');
    interceptor(req, (passedReq) => {
      expect(passedReq.withCredentials).toBeFalse();
      expect(authServiceSpy.getUser).not.toHaveBeenCalled();
      return of(new HttpResponse({ status: 200 }));
    }).subscribe(() => {
      done();
    });
  });

  it('should strip skip-interceptor header, keep withCredentials=true, and skip 401 handling when present', (done) => {
    const headers = new HttpHeaders().set(MC_AUTH_SKIP_INTERCEPTOR, 'true');
    const req = new HttpRequest('POST', 'https://api.example.com/oauth/token', {}, { headers });
    const error = new HttpErrorResponse({ status: 401, statusText: 'Unauthorized' });

    interceptor(req, (clonedReq) => {
      expect(clonedReq.headers.has(MC_AUTH_SKIP_INTERCEPTOR)).toBeFalse();
      expect(clonedReq.withCredentials).toBeTrue();
      expect(authServiceSpy.getUser).not.toHaveBeenCalled();
      return throwError(() => error);
    }).subscribe({
      error: (err) => {
        expect(err).toBe(error);
        expect(authServiceSpy.removeUser).not.toHaveBeenCalled();
        done();
      }
    });
  });

  it('should not call removeUser on 401 when user is undefined', (done) => {
    authServiceSpy.getUser.and.returnValue(of(undefined));
    const req = new HttpRequest('GET', 'https://api.example.com/data');
    const error = new HttpErrorResponse({ status: 401, statusText: 'Unauthorized' });

    interceptor(req, () => throwError(() => error)).subscribe({
      error: (err) => {
        expect(err).toBe(error);
        expect(authServiceSpy.removeUser).not.toHaveBeenCalled();
        done();
      }
    });
  });

  it('should call removeUser when 401 HttpResponse is received for authenticated user', (done) => {
    const user = new MCUser();
    authServiceSpy.getUser.and.returnValue(of(user));
    const req = new HttpRequest('GET', 'https://api.example.com/data');

    interceptor(req, () => of(new HttpResponse({ status: 401 }))).subscribe(() => {
      expect(authServiceSpy.removeUser).toHaveBeenCalled();
      done();
    });
  });

  it('should call removeUser and rethrow when 401 HttpErrorResponse is thrown for authenticated user', (done) => {
    const user = new MCUser();
    authServiceSpy.getUser.and.returnValue(of(user));
    const req = new HttpRequest('GET', 'https://api.example.com/data');
    const error = new HttpErrorResponse({ status: 401, statusText: 'Unauthorized' });

    interceptor(req, () => throwError(() => error)).subscribe({
      error: (err) => {
        expect(err).toBe(error);
        expect(authServiceSpy.removeUser).toHaveBeenCalled();
        done();
      }
    });
  });

  it('should navigate to unauthorizedRedirectUrl when configured on 401', (done) => {
    const routerSpy = jasmine.createSpyObj('Router', ['navigateByUrl']);
    const user = new MCUser();
    authServiceSpy.getUser.and.returnValue(of(user));
    authServiceSpy.removeUser.and.returnValue(of(undefined));

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: MC_AUTH_CONFIG, useValue: { baseUrl: 'https://api.example.com', unauthorizedRedirectUrl: '/login' } },
        { provide: MCAuthenticationService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    });

    const req = new HttpRequest('GET', 'https://api.example.com/data');
    const error = new HttpErrorResponse({ status: 401, statusText: 'Unauthorized' });

    interceptor(req, () => throwError(() => error)).subscribe({
      error: (err) => {
        expect(err).toBe(error);
        expect(authServiceSpy.removeUser).toHaveBeenCalled();
        expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/login');
        done();
      }
    });
  });
});
