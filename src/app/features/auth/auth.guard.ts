import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanActivateFn, Router } from '@angular/router';
import { filter, map, take } from 'rxjs';
import { AuthService, AuthState } from './auth.service';

/** Where to send this state instead of `path`, or null to let it in. */
export function redirectFor(
  state: Exclude<AuthState, { status: 'loading' }>,
  path: string,
  adminOnly = false,
): string | null {
  const only = (page: string) => (path === page ? null : page);
  if (state.status === 'signedOut') return only('login');
  if (state.profile.mustChangePassword) return only('change-password');

  const isAdmin = state.profile.role === 'admin';
  if (path === 'login' || path === 'change-password') return '';
  if (path === '') return isAdmin ? 'vans' : null;
  return adminOnly && !isAdmin ? '' : null;
}

export const authGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  return toObservable(inject(AuthService).state).pipe(
    filter((state) => state.status !== 'loading'),
    take(1),
    map((state) => {
      const target = redirectFor(
        state,
        route.routeConfig?.path ?? '',
        route.data['adminOnly'] === true,
      );
      return target === null || router.parseUrl(`/${target}`);
    }),
  );
};
