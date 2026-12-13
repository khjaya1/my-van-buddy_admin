import { records, text } from '../../shared/firebase/records';

/** `independent` is the hidden organisation of a single van owner. */
export type OrgType = 'company' | 'independent';

export interface Org {
  id: string;
  name: string;
  type: OrgType;
}

export function parseOrgs(value: unknown): Org[] {
  return records(value)
    .map(([id, record]): Org => ({
      id,
      name: text(record['name']) ?? '',
      type: record['type'] === 'independent' ? 'independent' : 'company',
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
