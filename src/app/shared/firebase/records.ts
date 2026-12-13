/** The children of a database node that are objects, with their keys. */
export function records(value: unknown): [string, Record<string, unknown>][] {
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).filter(
    (entry): entry is [string, Record<string, unknown>] =>
      typeof entry[1] === 'object' && entry[1] !== null,
  );
}

export function text(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}
