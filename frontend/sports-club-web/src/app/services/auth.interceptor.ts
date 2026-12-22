import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { API_BASE_URL } from './api.config';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(API_BASE_URL)) return next(request);
  const auth = inject(AuthService);
  const authorized = (token: string | null) => request.clone({
    withCredentials: true,
    ...(token ? { setHeaders: { Authorization: `Bearer ${token}` } } : {})
  });
  const isAuthFlow = /\/auth\/(login|register|refresh|logout)(\?|$)/.test(request.url);

  return next(authorized(auth.accessToken())).pipe(catchError((error: unknown) => {
    if (!(error instanceof HttpErrorResponse) || error.status !== 401 || isAuthFlow) {
      return throwError(() => error);
    }
    return auth.refresh().pipe(
      switchMap(refreshed => refreshed ? next(authorized(auth.accessToken())) : throwError(() => error))
    );
  }));
};
