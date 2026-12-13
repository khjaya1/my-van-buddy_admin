const roles = ['admin', 'manager', 'owner', 'driver', 'passenger'] as const;

export type UserRole = (typeof roles)[number];

/** The `users/{uid}` record in the database. */
export interface UserProfile {
  uid: string;
  name: string;
  role: UserRole;
  orgId: string | null;
  vanId: string | null;
  active: boolean;
  mustChangePassword: boolean;
}

/** Null when the record is missing or has no known role. */
export function parseUserProfile(uid: string, value: unknown): UserProfile | null {
  if (typeof value !== 'object' || value === null) return null;
  const record = value as Record<string, unknown>;
  const role = roles.find((known) => known === record['role']);
  if (!role) return null;

  const text = (key: string) => (typeof record[key] === 'string' ? record[key] : null);
  return {
    uid,
    name: text('name') ?? '',
    role,
    orgId: text('orgId'),
    vanId: text('vanId'),
    // Only an explicit true grants access
    active: record['active'] === true,
    mustChangePassword: record['mustChangePassword'] === true,
  };
}

/** Why this account may not use the portal, or null when it may. */
export function portalAccessError(profile: UserProfile | null): string | null {
  if (!profile) return 'This account is not set up yet.';
  if (!profile.active) return 'This account has been disabled.';
  if (profile.role === 'driver' || profile.role === 'passenger') {
    return 'Drivers and passengers use the My Van Buddy phone app.';
  }
  return null;
}
