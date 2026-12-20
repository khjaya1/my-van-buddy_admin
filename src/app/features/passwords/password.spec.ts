import { Account } from '../accounts/account';
import { findAccounts, phoneChangeMessage, resettable } from './password';

const account = (uid: string, role: Account['role'], orgId: string | null = 'a'): Account => ({
  uid,
  name: uid,
  phone: '+94771234567',
  role,
  orgId,
  vanId: null,
  active: true,
  mustChangePassword: false,
});

const everyone = [
  account('admin', 'admin', null),
  account('boss', 'manager'),
  account('dan', 'driver'),
  account('pat', 'passenger'),
  account('other', 'passenger', 'b'),
];

describe('password resets', () => {
  it('offers an admin everyone but themselves', () => {
    const names = resettable(everyone, everyone[0]).map((entry) => entry.uid);
    expect(names).toEqual(['boss', 'dan', 'other', 'pat']);
  });

  it("offers a manager their organisation's drivers and passengers", () => {
    const names = resettable(everyone, everyone[1]).map((entry) => entry.uid);
    expect(names).toEqual(['dan', 'pat']);
    expect(resettable(everyone, everyone[2])).toEqual([]);
  });

  it('finds people by name or by a number typed either way', () => {
    expect(findAccounts(everyone, 'PAT').map((entry) => entry.uid)).toEqual(['pat']);
    expect(findAccounts(everyone, '077 123 4567')).toHaveLength(5);
    expect(findAccounts(everyone, '+94 77-123')).toHaveLength(5);
    expect(findAccounts(everyone, '0719999999')).toEqual([]);
  });
});

describe('phone change messages', () => {
  it('words each refusal the same way for everyone', () => {
    expect(phoneChangeMessage({ code: 'functions/already-exists' })).toContain('already has an account');
    expect(phoneChangeMessage({ code: 'functions/permission-denied' })).toContain('cannot change');
    expect(phoneChangeMessage({ code: 'functions/invalid-argument' })).toContain('valid phone');
    expect(phoneChangeMessage(new Error('boom'))).toContain('Could not change');
  });
});
