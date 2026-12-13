import { records, text } from '../../shared/firebase/records';

export type DestinationKind = 'school' | 'office';

export interface Point {
  lat: number;
  lng: number;
}

/** A school or office the van travels to. */
export interface Destination extends Point {
  id: string;
  label: string;
  kind: DestinationKind;
  /** Morning order. */
  order: number;
  /** Null until set: the evening trip is then the morning one reversed. */
  eveningOrder: number | null;
}

export type DestinationDetails = Point & { label: string; kind: DestinationKind };

export function parsePoint(value: unknown): Point | null {
  if (typeof value !== 'object' || value === null) return null;
  const { lat, lng } = value as Record<string, unknown>;
  return typeof lat === 'number' && typeof lng === 'number' ? { lat, lng } : null;
}

/** In morning order. Entries without a position are left out. */
export function parseDestinations(value: unknown): Destination[] {
  const number = (entry: unknown) => (typeof entry === 'number' ? entry : null);
  return records(value)
    .flatMap(([id, record]): Destination[] => {
      const point = parsePoint(record);
      if (!point) return [];
      return [
        {
          ...point,
          id,
          label: text(record['label']) ?? '',
          kind: record['kind'] === 'office' ? 'office' : 'school',
          order: number(record['order']) ?? 0,
          eveningOrder: number(record['eveningOrder']),
        },
      ];
    })
    .sort((a, b) => a.order - b.order);
}

/** `morning` must be in morning order. The app uses the same fallback. */
export function eveningList(morning: Destination[]): Destination[] {
  if (morning.some((entry) => entry.eveningOrder === null)) return [...morning].reverse();
  return [...morning].sort((a, b) => a.eveningOrder! - b.eveningOrder!);
}

/** Both orders are always written together, so that changing one keeps the other. */
function orderWrites(morning: string[], evening: string[]): Record<string, number> {
  const writes: Record<string, number> = {};
  morning.forEach((id, index) => (writes[`destinations/${id}/order`] = index + 1));
  evening.forEach((id, index) => (writes[`destinations/${id}/eveningOrder`] = index + 1));
  return writes;
}

const ids = (list: Destination[]) => list.map((entry) => entry.id);

export type Trip = 'morning' | 'evening';

/** Swaps a destination with its neighbour. Writes are relative to the van. */
export function moveWrites(
  morning: Destination[],
  trip: Trip,
  id: string,
  step: -1 | 1,
): Record<string, number> {
  const orders = { morning: ids(morning), evening: ids(eveningList(morning)) };
  const list = orders[trip];
  const from = list.indexOf(id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= list.length) return {};
  [list[from], list[to]] = [list[to], list[from]];
  return orderWrites(orders.morning, orders.evening);
}

/** A new destination is visited last in the morning and first in the evening. */
export function addWrites(
  morning: Destination[],
  id: string,
  details: DestinationDetails,
): Record<string, unknown> {
  const writes: Record<string, unknown> = orderWrites(ids(morning), []);
  ids(eveningList(morning)).forEach(
    (other, index) => (writes[`destinations/${other}/eveningOrder`] = index + 2),
  );
  writes[`destinations/${id}`] = { ...details, order: morning.length + 1, eveningOrder: 1 };
  return writes;
}

export function removeWrites(morning: Destination[], id: string): Record<string, unknown> {
  const without = (list: Destination[]) => ids(list).filter((other) => other !== id);
  return {
    ...orderWrites(without(morning), without(eveningList(morning))),
    [`destinations/${id}`]: null,
  };
}
