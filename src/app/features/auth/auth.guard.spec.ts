import { redirectFor } from './auth.guard';
import { UserProfile } from './user-profile';

const profile: UserProfile = {
  uid: 'u',
  name: 'Test',
  role: 'admin',
  orgId: null,
  vanId: null,
  active: true,
  mustChangePassword: false,
};
const signedIn = (changes: Partial<UserProfile> = {}) => ({
  status: 'signedIn' as const,
  profile: { ...profile, ...changes },
});

describe('redirectFor', () => {
  it('keeps signed-out people on the sign-in page', () => {
    expect(redirectFor({ status: 'signedOut' }, 'vans', ['admin'])).toBe('login');
    expect(redirectFor({ status: 'signedOut' }, 'login')).toBeNull();
  });

  it('forces a password change first', () => {
    const state = signedIn({ mustChangePassword: true });
    expect(redirectFor(state, 'vans', ['admin'])).toBe('change-password');
    expect(redirectFor(state, 'change-password')).toBeNull();
  });

  it('lets an admin reach the admin pages', () => {
    expect(redirectFor(signedIn(), 'vans', ['admin'])).toBeNull();
    expect(redirectFor(signedIn(), 'vans/:vanId', ['admin'])).toBeNull();
    expect(redirectFor(signedIn(), '')).toBe('vans');
    expect(redirectFor(signedIn(), 'login')).toBe('');
  });

  it('sends a manager to the reports, and nowhere else', () => {
    const state = signedIn({ role: 'manager' });
    expect(redirectFor(state, 'vans', ['admin'])).toBe('');
    expect(redirectFor(state, '')).toBe('reports');
    expect(redirectFor(state, 'reports', ['admin', 'manager'])).toBeNull();
  });

  it('keeps an owner on the home page', () => {
    const state = signedIn({ role: 'owner' });
    expect(redirectFor(state, 'reports', ['admin', 'manager'])).toBe('');
    expect(redirectFor(state, '')).toBeNull();
  });
});
