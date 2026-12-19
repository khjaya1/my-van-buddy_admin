import { Account } from '../accounts/account';
import {
  BroadcastDraft,
  audienceUids,
  draftError,
  isHttpsLink,
  parseBroadcasts,
  parseInbox,
  unreadCount,
} from './broadcast';

const account = (uid: string, role: Account['role'], extra: Partial<Account> = {}): Account => ({
  uid,
  name: uid,
  phone: '',
  role,
  orgId: null,
  vanId: null,
  active: true,
  mustChangePassword: false,
  ...extra,
});

// The same people as the app's functions test, so that the two agree
const accounts: Account[] = [
  account('d1', 'driver', { orgId: 'orgA', vanId: 'vanA' }),
  account('d2', 'driver', { orgId: 'orgB', vanId: 'vanB' }),
  account('dOff', 'driver', { orgId: 'orgA', vanId: 'vanA', active: false }),
  account('m1', 'manager', { orgId: 'orgA' }),
  account('m2', 'manager', { orgId: 'orgB' }),
  account('o1', 'owner', { orgId: 'orgA', vanId: 'vanA' }),
  account('p1', 'passenger', { orgId: 'orgA' }),
  account('p2', 'passenger', { orgId: 'orgB' }),
  account('a1', 'admin'),
];
const base = { accounts, orgId: '', vanId: '', vanOrgId: null, vanRiderUids: [] };

const draft: BroadcastDraft = {
  type: 'update',
  audience: 'both',
  title: 'New version',
  body: 'Please update the app.',
  link: '',
  orgId: '',
  vanId: '',
};

describe('audienceUids', () => {
  it('sends to drivers and managers as vans, never owners or admins', () => {
    expect(audienceUids({ ...base, audience: 'vans' }).sort()).toEqual(['d1', 'd2', 'm1', 'm2']);
  });

  it('sends to passengers, and to both', () => {
    expect(audienceUids({ ...base, audience: 'passengers' }).sort()).toEqual(['p1', 'p2']);
    expect(audienceUids({ ...base, audience: 'both' }).sort()).toEqual([
      'd1',
      'd2',
      'm1',
      'm2',
      'p1',
      'p2',
    ]);
  });

  it("narrows to an organisation by each account's own organisation", () => {
    expect(audienceUids({ ...base, audience: 'both', orgId: 'orgA' }).sort()).toEqual([
      'd1',
      'm1',
      'p1',
    ]);
  });

  it("narrows to a van: its driver, its organisation's manager and its families", () => {
    const got = audienceUids({
      ...base,
      audience: 'both',
      vanId: 'vanA',
      vanOrgId: 'orgA',
      vanRiderUids: ['p2'],
    });
    expect(got.sort()).toEqual(['d1', 'm1', 'p2']);
  });

  it('reaches no manager for a van that cannot be found', () => {
    expect(audienceUids({ ...base, audience: 'vans', vanId: 'vanZ' })).toEqual([]);
  });
});

describe('draftError', () => {
  it('accepts a good draft', () => {
    expect(draftError(draft)).toBeNull();
    expect(draftError({ ...draft, link: 'https://example.com/app' })).toBeNull();
  });

  it('asks for a title and a message, within their limits', () => {
    expect(draftError({ ...draft, title: '  ' })).toBe('Enter a title.');
    expect(draftError({ ...draft, title: 'x'.repeat(61) })).toContain('60');
    expect(draftError({ ...draft, body: '' })).toBe('Enter the message.');
    expect(draftError({ ...draft, body: 'x'.repeat(301) })).toContain('300');
  });

  it('allows only an https link', () => {
    expect(draftError({ ...draft, link: 'http://example.com' })).toContain('https');
    expect(draftError({ ...draft, link: 'javascript:alert(1)' })).toContain('https');
    expect(isHttpsLink('https://example.com')).toBe(true);
    expect(isHttpsLink('https://')).toBe(false);
  });
});

describe('parsing', () => {
  it('lists broadcasts newest first and skips records that are not messages', () => {
    const list = parseBroadcasts({
      a: { type: 'notice', audience: 'vans', title: 'Old', body: 'x', at: 1 },
      b: { type: 'update', audience: 'both', title: 'New', body: 'x', at: 9, count: 4, pushed: 2 },
      c: { type: 'ad', audience: 'both', title: 'x', body: 'x', at: 5 },
      d: 'junk',
    });
    expect(list.map((item) => item.title)).toEqual(['New', 'Old']);
    expect(list[0]).toMatchObject({ count: 4, pushed: 2 });
    expect(list[1].count).toBeNull();
  });

  it('counts unread inbox messages and keeps only an https link', () => {
    const list = parseInbox({
      a: { type: 'update', title: 'One', body: 'x', at: 1, link: 'http://x.lk' },
      b: { type: 'promotion', title: 'Two', body: 'x', at: 2, read: true, link: 'https://x.lk' },
    });
    expect(list.map((message) => message.title)).toEqual(['Two', 'One']);
    expect(list[0].link).toBe('https://x.lk');
    expect(list[1].link).toBeNull();
    expect(unreadCount(list)).toBe(1);
  });
});
