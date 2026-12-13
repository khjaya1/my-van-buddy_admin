import { pageFor } from './auth.guard';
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

describe('pageFor', () => {
  it('sends each state to its page', () => {
    expect(pageFor({ status: 'signedOut' })).toBe('login');
    expect(pageFor({ status: 'signedIn', profile })).toBe('');
    expect(pageFor({ status: 'signedIn', profile: { ...profile, mustChangePassword: true } })).toBe(
      'change-password',
    );
  });
});
