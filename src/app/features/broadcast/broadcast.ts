import { records, text } from '../../shared/firebase/records';
import { Account } from '../accounts/account';

export const messageTypes = ['update', 'promotion', 'notice'] as const;
export type MessageType = (typeof messageTypes)[number];

export const audiences = ['vans', 'passengers', 'both'] as const;
export type Audience = (typeof audiences)[number];

/** The same words the app uses for each kind of message. */
export const typeLabels: Record<MessageType, string> = {
  update: 'Update',
  promotion: 'Offer',
  notice: 'Notice',
};

export const audienceLabels: Record<Audience, string> = {
  vans: 'Vans (drivers and managers)',
  passengers: 'Passengers (parents and adult passengers)',
  both: 'Both',
};

export const titleMax = 60;
export const bodyMax = 300;
export const linkMax = 300;

/** What an admin types. */
export interface BroadcastDraft {
  type: MessageType;
  audience: Audience;
  title: string;
  body: string;
  link: string;
  /** Empty for everyone. */
  orgId: string;
  /** Empty for every van; wins over [orgId]. */
  vanId: string;
}

/** `broadcasts/{id}`: a message an admin sent. */
export interface Broadcast {
  id: string;
  type: MessageType;
  audience: Audience;
  title: string;
  body: string;
  link: string | null;
  orgId: string | null;
  vanId: string | null;
  at: number;
  /** People it reached; set by the server once delivered. */
  count: number | null;
  /** Phones the push reached. */
  pushed: number | null;
}

/** `inbox/{uid}/{id}`: a message in someone's bell. */
export interface InboxMessage {
  id: string;
  type: MessageType;
  title: string;
  body: string;
  link: string | null;
  at: number;
  read: boolean;
}

export function isHttpsLink(value: string): boolean {
  return value.length <= linkMax && /^https:\/\/\S+$/.test(value);
}

/** What is wrong with the draft, or null when it can be sent. */
export function draftError(draft: BroadcastDraft): string | null {
  const title = draft.title.trim();
  const body = draft.body.trim();
  const link = draft.link.trim();
  if (!title) return 'Enter a title.';
  if (title.length > titleMax) return `Keep the title to ${titleMax} characters.`;
  if (!body) return 'Enter the message.';
  if (body.length > bodyMax) return `Keep the message to ${bodyMax} characters.`;
  if (link && !isHttpsLink(link)) return 'The link must start with https://';
  return null;
}

function known<T extends string>(list: readonly T[], value: unknown): T | null {
  return list.find((item) => item === value) ?? null;
}

function number(value: unknown): number | null {
  return typeof value === 'number' ? value : null;
}

/** Newest first; records that are not messages are left out. */
export function parseBroadcasts(value: unknown): Broadcast[] {
  return records(value)
    .flatMap(([id, record]) => {
      const type = known(messageTypes, record['type']);
      const audience = known(audiences, record['audience']);
      const title = text(record['title']);
      const body = text(record['body']);
      const at = number(record['at']);
      if (!type || !audience || title === null || body === null || at === null) return [];
      return [
        {
          id,
          type,
          audience,
          title,
          body,
          link: text(record['link']),
          orgId: text(record['orgId']),
          vanId: text(record['vanId']),
          at,
          count: number(record['count']),
          pushed: number(record['pushed']),
        },
      ];
    })
    .sort((a, b) => b.at - a.at);
}

/** Newest first; records that are not messages are left out. */
export function parseInbox(value: unknown): InboxMessage[] {
  return records(value)
    .flatMap(([id, record]) => {
      const type = known(messageTypes, record['type']);
      const title = text(record['title']);
      const body = text(record['body']);
      const at = number(record['at']);
      if (!type || title === null || body === null || at === null) return [];
      const link = text(record['link']);
      return [
        {
          id,
          type,
          title,
          body,
          link: link && isHttpsLink(link) ? link : null,
          at,
          read: record['read'] === true,
        },
      ];
    })
    .sort((a, b) => b.at - a.at);
}

export function unreadCount(messages: InboxMessage[]): number {
  return messages.filter((message) => !message.read).length;
}

export interface AudienceInput {
  accounts: Account[];
  audience: Audience;
  orgId: string;
  vanId: string;
  /** The organisation that owns [vanId]. */
  vanOrgId: string | null;
  /** Accounts with a rider on [vanId]. */
  vanRiderUids: string[];
}

/**
 * The accounts a broadcast would reach. The server decides with the same
 * rules (`audienceUids` in the app's functions), so this is the number shown
 * before sending:
 * - "vans" are drivers and organisation managers, "passengers" are parents and
 *   adult passengers; owners and admins never get a broadcast;
 * - a van wins over an organisation: its driver, the manager of its
 *   organisation, and the accounts with a rider on it;
 * - an organisation matches the account's own organisation;
 * - inactive accounts get nothing.
 */
export function audienceUids(input: AudienceInput): string[] {
  const { accounts, audience, orgId, vanId, vanOrgId } = input;
  const wantsVans = audience === 'vans' || audience === 'both';
  const wantsPassengers = audience === 'passengers' || audience === 'both';
  const riders = new Set(input.vanRiderUids);
  const inOrg = (account: Account) => !orgId || account.orgId === orgId;

  return accounts
    .filter((account) => {
      if (!account.active) return false;
      if (account.role === 'driver' && wantsVans) {
        return vanId ? account.vanId === vanId : inOrg(account);
      }
      if (account.role === 'manager' && wantsVans) {
        return vanId ? vanOrgId !== null && account.orgId === vanOrgId : inOrg(account);
      }
      if (account.role === 'passenger' && wantsPassengers) {
        return vanId ? riders.has(account.uid) : inOrg(account);
      }
      return false;
    })
    .map((account) => account.uid);
}
