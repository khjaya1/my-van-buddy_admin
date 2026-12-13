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
    expect(redirectFor({ status: 'signedOut' }, 'vans', true)).toBe('login');
    expect(redirectFor({ status: 'signedOut' }, 'login')).toBeNull();
  });

  it('forces a password change first', () => {
    const state = signedIn({ mustChangePassword: true });
    expect(redirectFor(state, 'vans', true)).toBe('change-password');
    expect(redirectFor(state, 'change-password')).toBeNull();
  });

  it('lets an admin reach the admin pages', () => {
    expect(redirectFor(signedIn(), 'vans', true)).toBeNull();
    expect(redirectFor(signedIn(), 'vans/:vanId', true)).toBeNull();
    expect(redirectFor(signedIn(), '')).toBe('vans');
    expect(redirectFor(signedIn(), 'login')).toBe('');
  });

  it('keeps other staff on the home page', () => {
    const state = signedIn({ role: 'manager' });
    expect(redirectFor(state, 'vans', true)).toBe('');
    expect(redirectFor(state, '')).toBeNull();
  });
});
