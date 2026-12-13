import { records, text } from '../../shared/firebase/records';
import { Destination, Point, parseDestinations, parsePoint } from './destination';

export interface Van {
  id: string;
  orgId: string | null;
  plate: string;
  name: string;
  driverUid: string | null;
  maxPassengers: number | null;
  /** The driver's home: never log it. */
  start: Point | null;
  /** In morning order. */
  destinations: Destination[];
}

export function parseVans(value: unknown): Van[] {
  return records(value)
    .map(([id, record]) => ({
      id,
      orgId: text(record['orgId']),
      plate: text(record['plate']) ?? '',
      name: text(record['name']) ?? '',
      driverUid: text(record['driverUid']),
      maxPassengers: typeof record['maxPassengers'] === 'number' ? record['maxPassengers'] : null,
      start: parsePoint(record['start']),
      destinations: parseDestinations(record['destinations']),
    }))
    .sort((a, b) => a.plate.localeCompare(b.plate));
}

/** Upper case with single spaces, or null when it cannot be a plate. */
export function normalizePlate(input: string): string | null {
  const plate = input.trim().replace(/\s+/g, ' ').toUpperCase();
  return /^(?=.*\d)[A-Z0-9 -]{2,15}$/.test(plate) ? plate : null;
}

/** Spaces and hyphens do not make a different plate. */
export function plateTaken(vans: Van[], plate: string, exceptId?: string): boolean {
  const key = (value: string) => value.replace(/[\s-]/g, '').toUpperCase();
  return vans.some((van) => van.id !== exceptId && key(van.plate) === key(plate));
}

export function seatsText(taken: number, max: number | null): string {
  if (max === null) return `${taken} passengers, no limit set`;
  const over = taken > max ? ', over the limit' : taken === max ? ', full' : '';
  return `${taken} of ${max} seats taken${over}`;
}

/** Who a new van belongs to: an existing organisation, or a single owner. */
export type VanOwner = { orgId: string } | { ownerName: string };

export interface NewVan {
  plate: string;
  name: string;
  owner: VanOwner;
}

/** The single write that adds a van, and its hidden organisation if needed. */
export function newVanWrites(van: NewVan, vanId: string, newOrgId: string): Record<string, object> {
  const { owner, plate } = van;
  const orgId = 'orgId' in owner ? owner.orgId : newOrgId;
  const writes: Record<string, object> = {
    [`vans/${vanId}`]: { orgId, plate, name: van.name || plate },
  };
  if ('ownerName' in owner) {
    writes[`orgs/${orgId}`] = { name: owner.ownerName, type: 'independent' };
  }
  return writes;
}
