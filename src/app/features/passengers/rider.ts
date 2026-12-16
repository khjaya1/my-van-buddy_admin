import { records, text } from '../../shared/firebase/records';
import { Point, parsePoint } from '../vans/destination';

export interface Home extends Point {
  label: string;
}

/** One child or adult who takes a seat. The app's DATA_MODEL.md describes it. */
export interface Rider {
  id: string;
  name: string;
  /** The parent's or adult passenger's sign-in account. */
  accountUid: string;
  home: Home | null;
  destinationId: string;
  /** Morning pickup order. Drop-offs are the reverse. */
  order: number;
  morning: boolean;
  afternoon: boolean;
  /** Whole rupees. Null on records from before fees were asked. */
  monthlyFee: number | null;
}

export type RiderDetails = Pick<
  Rider,
  'name' | 'destinationId' | 'morning' | 'afternoon' | 'home'
> & {
  /** Left out to keep a record without a fee as it is. */
  monthlyFee?: number;
};

/** The largest fee accepted, as in the database rules. */
const maxMonthlyFee = 1_000_000;

/** Whole rupees from what was typed, such as `2,500`. Null when it is not one. */
export function parseFee(input: string): number | null {
  const typed = input.trim();
  // A comma anywhere else may be a decimal point, so it is refused
  if (!/^(\d+|\d{1,3}([ ,]\d{3})+)$/.test(typed)) return null;
  const fee = Number(typed.replace(/[ ,]/g, ''));
  return fee <= maxMonthlyFee ? fee : null;
}

export function parseRiders(value: unknown): Rider[] {
  return records(value)
    .map(([id, record]): Rider => {
      const point = parsePoint(record['home']);
      const label = text((record['home'] as Record<string, unknown> | undefined)?.['label']);
      return {
        id,
        name: text(record['name']) ?? '',
        accountUid: text(record['accountUid']) ?? '',
        home: point && { ...point, label: label ?? '' },
        destinationId: text(record['destinationId']) ?? '',
        order: typeof record['order'] === 'number' ? record['order'] : 0,
        morning: record['morning'] === true,
        afternoon: record['afternoon'] === true,
        monthlyFee: typeof record['monthlyFee'] === 'number' ? record['monthlyFee'] : null,
      };
    })
    .sort((a, b) => a.order - b.order);
}

/** An adult rides on their own account: the two names match. */
export function accountText(riderName: string, account: { name: string; phone: string }): string {
  const plain = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();
  const holder = plain(riderName) === plain(account.name) ? 'Self' : account.name;
  return `${holder}, ${account.phone}`;
}

export function seatsTaken(riders: Rider[]): { morning: number; afternoon: number } {
  return {
    morning: riders.filter((rider) => rider.morning).length,
    afternoon: riders.filter((rider) => rider.afternoon).length,
  };
}

export function seatsText(riders: Rider[], max: number | null): string {
  const taken = seatsTaken(riders);
  const trip = (count: number) => {
    if (max === null) return `${count}`;
    return `${count} of ${max}${count > max ? ' (over)' : count === max ? ' (full)' : ''}`;
  };
  return `Morning ${trip(taken.morning)}, afternoon ${trip(taken.afternoon)}`;
}

/** The trips that have no seat left for this rider. */
export function fullTrips(
  riders: Rider[],
  max: number | null,
  wanted: { morning: boolean; afternoon: boolean },
  exceptId?: string,
): string[] {
  if (max === null) return [];
  const taken = seatsTaken(riders.filter((rider) => rider.id !== exceptId));
  return (['morning', 'afternoon'] as const).filter((trip) => wanted[trip] && taken[trip] >= max);
}

/** A new rider is picked up last. `linked` accounts keep their payment hold date. */
export function addRiderWrites(
  vanId: string,
  riderId: string,
  riders: Rider[],
  details: RiderDetails,
  accountUid: string,
  linked: boolean,
): Record<string, unknown> {
  const order = Math.max(0, ...riders.map((rider) => rider.order)) + 1;
  const writes: Record<string, unknown> = {
    [`passengers/${vanId}/${riderId}`]: { ...details, accountUid, order },
  };
  if (!linked) writes[`access/${accountUid}/${vanId}`] = true;
  return writes;
}

/** The account loses the van with its last rider on it. */
export function removeRiderWrites(
  vanId: string,
  riders: Rider[],
  rider: Rider,
): Record<string, null> {
  const writes: Record<string, null> = { [`passengers/${vanId}/${rider.id}`]: null };
  const others = riders.filter((other) => other.id !== rider.id);
  // Records from before parent accounts have no accountUid
  if (rider.accountUid && !others.some((other) => other.accountUid === rider.accountUid)) {
    writes[`access/${rider.accountUid}/${vanId}`] = null;
  }
  return writes;
}

export function moveRiderWrites(
  vanId: string,
  riders: Rider[],
  id: string,
  step: -1 | 1,
): Record<string, number> {
  const list = riders.map((rider) => rider.id);
  const from = list.indexOf(id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= list.length) return {};
  [list[from], list[to]] = [list[to], list[from]];
  return Object.fromEntries(
    list.map((riderId, index) => [`passengers/${vanId}/${riderId}/order`, index + 1]),
  );
}
