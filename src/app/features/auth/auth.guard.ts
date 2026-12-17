import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanActivateFn, Router } from '@angular/router';
import { filter, map, take } from 'rxjs';
import { AuthService, AuthState } from './auth.service';
import { UserRole } from './user-profile';

/** Where to send this state instead of `path`, or null to let it in. */
export function redirectFor(
  state: Exclude<AuthState, { status: 'loading' }>,
  path: string,
  roles?: readonly UserRole[],
): string | null {
  const only = (page: string) => (path === page ? null : page);
  if (state.status === 'signedOut') return only('login');
  if (state.profile.mustChangePassword) return only('change-password');

  const { role } = state.profile;
  if (path === 'login' || path === 'change-password') return '';
  if (path === '') return role === 'admin' ? 'vans' : role === 'manager' ? 'reports' : null;
  return roles && !roles.includes(role) ? '' : null;
}

export const authGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  return toObservable(inject(AuthService).state).pipe(
    filter((state) => state.status !== 'loading'),
    take(1),
    map((state) => {
      const target = redirectFor(state, route.routeConfig?.path ?? '', route.data['roles']);
      return target === null || router.parseUrl(`/${target}`);
    }),
  );
};
