import { loginEmail } from '../auth/phone';
import { UserProfile, parseUserProfile } from '../auth/user-profile';
import { records, text } from '../../shared/firebase/records';

export interface Account extends UserProfile {
  phone: string;
}

export function parseAccounts(value: unknown): Account[] {
  return records(value).flatMap(([uid, record]) => {
    const profile = parseUserProfile(uid, record);
    return profile ? [{ ...profile, phone: text(record['phone']) ?? '' }] : [];
  });
}

export type NewAccount = {
  name: string;
  /** Already normalised. */
  phone: string;
  orgId: string;
} & (
  | {
      role: 'owner' | 'driver';
      vanId: string;
      /** Whether this person becomes the van's driver. */
      drives: boolean;
    }
  /** A manager looks after every van of the organisation. */
  | { role: 'manager' }
);

/** The single write that goes with a new sign-in account. */
export function accountWrites(account: NewAccount, uid: string): Record<string, unknown> {
  const { name, phone, role, orgId } = account;
  const van = account.role === 'manager' ? {} : { vanId: account.vanId };
  const writes: Record<string, unknown> = {
    [`users/${uid}`]: {
      name,
      phone,
      role,
      orgId,
      ...van,
      active: true,
      mustChangePassword: true,
    },
    [`phoneIndex/${phone}`]: uid,
  };
  if (account.role !== 'manager' && account.drives) {
    writes[`vans/${account.vanId}/driverUid`] = uid;
  }
  return writes;
}

/** Characters that cannot be mistaken for each other when read aloud or copied. */
const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';

export function temporaryPassword(): string {
  const random = crypto.getRandomValues(new Uint32Array(10));
  return Array.from(random, (value) => alphabet[value % alphabet.length]).join('');
}

/** A message that is safe to show the user. */
export class AccountError extends Error {}

export function orphanedAccountMessage(phone: string): string {
  return (
    `A sign-in account for ${phone} exists without a record. Remove ` +
    `${loginEmail(phone)} under Authentication in the Firebase console, then try again.`
  );
}
