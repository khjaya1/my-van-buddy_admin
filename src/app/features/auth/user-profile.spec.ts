import { parseUserProfile, portalAccessError } from './user-profile';

const record = (role: string, active: unknown = true) =>
  parseUserProfile('u', { name: 'Test', role, active });

describe('portal access', () => {
  it('lets active staff in', () => {
    for (const role of ['admin', 'manager', 'owner']) {
      expect(portalAccessError(record(role)), role).toBeNull();
    }
  });

  it('keeps drivers and passengers out', () => {
    for (const role of ['driver', 'passenger']) {
      expect(portalAccessError(record(role)), role).not.toBeNull();
    }
  });

  it('only treats an explicit true as active', () => {
    for (const active of [false, 'true', null]) {
      expect(portalAccessError(record('admin', active))).toBe('This account has been disabled.');
    }
  });

  it('rejects a missing record or unknown role', () => {
    expect(parseUserProfile('u', null)).toBeNull();
    expect(record('boss')).toBeNull();
    expect(portalAccessError(null)).not.toBeNull();
  });
});
