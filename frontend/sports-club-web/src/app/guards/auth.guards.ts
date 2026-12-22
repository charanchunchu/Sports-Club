import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const memberGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.signedIn()) return true;
  return auth.refresh().pipe(map(signedIn => signedIn ? true : router.createUrlTree(['/login'])));
};

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.signedIn()) return auth.isAdmin() ? true : router.createUrlTree(['/dashboard']);
  return auth.refresh().pipe(map(signedIn => signedIn && auth.isAdmin() ? true : router.createUrlTree(['/login'])));
};
