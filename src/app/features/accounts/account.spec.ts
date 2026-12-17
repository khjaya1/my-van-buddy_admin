import { accountWrites, parseAccounts, temporaryPassword } from './account';

const account = {
  name: 'Sam',
  phone: '+94771234567',
  role: 'owner' as const,
  orgId: 'o',
  vanId: 'v',
  drives: true,
};

describe('accounts', () => {
  it('writes the user, the phone index and the driver together', () => {
    expect(accountWrites(account, 'u')).toEqual({
      'users/u': {
        name: 'Sam',
        phone: '+94771234567',
        role: 'owner',
        orgId: 'o',
        vanId: 'v',
        active: true,
        mustChangePassword: true,
      },
      'phoneIndex/+94771234567': 'u',
      'vans/v/driverUid': 'u',
    });
  });

  it('leaves the van driver alone for an owner who does not drive', () => {
    const writes = accountWrites({ ...account, drives: false }, 'u');
    expect(Object.keys(writes)).toEqual(['users/u', 'phoneIndex/+94771234567']);
  });

  it('gives a manager an organisation and no van', () => {
    const { name, phone, orgId } = account;
    const writes = accountWrites({ name, phone, orgId, role: 'manager' }, 'u');
    expect(Object.keys(writes)).toEqual(['users/u', 'phoneIndex/+94771234567']);
    expect(writes['users/u']).not.toHaveProperty('vanId');
  });

  it('parses accounts and skips unknown roles', () => {
    const parsed = parseAccounts({ a: { role: 'driver', phone: '+9471' }, b: { role: 'boss' } });
    expect(parsed.map((entry) => [entry.uid, entry.phone])).toEqual([['a', '+9471']]);
  });

  it('makes long enough, different temporary passwords', () => {
    const first = temporaryPassword();
    expect(first).toMatch(/^[a-z2-9]{10}$/);
    expect(temporaryPassword()).not.toBe(first);
  });
});
