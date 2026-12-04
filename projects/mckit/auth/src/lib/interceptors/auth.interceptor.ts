import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { MC_AUTH_CONFIG, MC_AUTH_SKIP_INTERCEPTOR } from '../entities/mc-auth-config';
import { MCAuthenticationService } from '../services/authentication.service';
import { catchError, switchMap, tap } from 'rxjs';

export { MC_AUTH_SKIP_INTERCEPTOR };

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const config = inject(MC_AUTH_CONFIG);
  const authService = inject(MCAuthenticationService);
  const router = inject(Router, { optional: true });

  if (req.url.indexOf(config.baseUrl) == -1) {
    return next(req);
  }

  if (req.headers.has(MC_AUTH_SKIP_INTERCEPTOR)) {
    const clonedReq = req.clone({ headers: req.headers.delete(MC_AUTH_SKIP_INTERCEPTOR) });
    return next(clonedReq);
  }

  const handleUnauthorized = () => {
    authService.removeUser().subscribe(() => {
      if (config.unauthorizedRedirectUrl && router) {
        router.navigateByUrl(config.unauthorizedRedirectUrl);
      } else if (typeof window !== 'undefined') {
        window.location.reload();
      }
    });
  };

  return authService.getUser().pipe(
    switchMap(user => {
      if (user == undefined) {
        return next(req);
      }

      const authReq = req.clone({
        headers: req.headers.set('Authorization', `Bearer ${user.access_token}`)
      });

      return next(authReq).pipe(
        tap(event => {
          if (event instanceof HttpResponse && event.status == 401) {
            handleUnauthorized();
          }
        }),
        catchError(err => {
          if (err instanceof HttpErrorResponse && err.status == 401) {
            handleUnauthorized();
          }

          throw err;
        })
      );
    })
  );
};
