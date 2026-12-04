import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { MC_AUTH_CONFIG, MC_AUTH_SKIP_INTERCEPTOR } from '../entities/mc-auth-config';
import { MCAuthenticationService } from '../services/authentication.service';
import { catchError, switchMap, tap } from 'rxjs';

export const authCookieInterceptor: HttpInterceptorFn = (req, next) => {

  const config = inject(MC_AUTH_CONFIG);
  const authService = inject(MCAuthenticationService);
  const router = inject(Router, { optional: true });

  // Solo aplicar credenciales si la petición va a nuestra API
  if (!req.url.startsWith(config.baseUrl)) {
    return next(req);
  }

  if (req.headers.has(MC_AUTH_SKIP_INTERCEPTOR)) {
    const clonedReq = req.clone({
      headers: req.headers.delete(MC_AUTH_SKIP_INTERCEPTOR),
      withCredentials: true
    });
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
      const reqWithCredentials = req.clone({
        withCredentials: true
      });

      if (user == undefined) {
        return next(reqWithCredentials);
      }

      return next(reqWithCredentials).pipe(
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
