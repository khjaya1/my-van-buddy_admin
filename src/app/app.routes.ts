import { Routes } from '@angular/router';
import { authGuard } from './features/auth/auth.guard';

const adminOnly = { canActivate: [authGuard], data: { roles: ['admin'] } };
const staffOnly = { canActivate: [authGuard], data: { roles: ['admin', 'manager'] } };

export const routes: Routes = [
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./features/home/home').then((m) => m.Home),
  },
  {
    path: 'login',
    canActivate: [authGuard],
    loadComponent: () => import('./features/auth/login').then((m) => m.Login),
  },
  {
    path: 'change-password',
    canActivate: [authGuard],
    loadComponent: () => import('./features/auth/change-password').then((m) => m.ChangePassword),
  },
  {
    path: 'vans',
    ...adminOnly,
    loadComponent: () => import('./features/vans/van-list').then((m) => m.VanList),
  },
  {
    path: 'vans/:vanId',
    ...adminOnly,
    loadComponent: () => import('./features/vans/van-detail').then((m) => m.VanDetail),
  },
  {
    path: 'organisations',
    ...adminOnly,
    loadComponent: () => import('./features/orgs/org-list').then((m) => m.OrgList),
  },
  {
    path: 'reports',
    ...staffOnly,
    loadComponent: () => import('./features/reports/reports').then((m) => m.Reports),
  },
  {
    path: 'broadcast',
    ...adminOnly,
    loadComponent: () => import('./features/broadcast/broadcast-page').then((m) => m.BroadcastPage),
  },
  {
    path: 'messages',
    ...staffOnly,
    loadComponent: () => import('./features/broadcast/messages').then((m) => m.Messages),
  },
  {
    path: 'passwords',
    ...staffOnly,
    loadComponent: () => import('./features/passwords/passwords').then((m) => m.Passwords),
  },
  { path: '**', redirectTo: '' },
];
