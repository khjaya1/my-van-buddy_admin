import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanActivateFn, Router } from '@angular/router';
import { filter, map, take } from 'rxjs';
import { AuthService, AuthState } from './auth.service';

/** The one page this state belongs on. */
export function pageFor(state: Exclude<AuthState, { status: 'loading' }>): string {
  if (state.status === 'signedOut') return 'login';
  return state.profile.mustChangePassword ? 'change-password' : '';
}

export const authGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  return toObservable(inject(AuthService).state).pipe(
    filter((state) => state.status !== 'loading'),
    take(1),
    map((state) => {
      const page = pageFor(state);
      return route.routeConfig?.path === page || router.parseUrl(`/${page}`);
    }),
  );
};
