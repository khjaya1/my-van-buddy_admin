import { records, text } from '../../shared/firebase/records';

/** As the app records them: see its DATA_MODEL.md. */
const statusNames = {
  travelled: 'Travelled',
  noShow: 'Did not appear',
  notTravelling: 'Not travelling',
  skipped: 'Skipped',
  pending: 'Not marked',
};

export type RiderStatus = keyof typeof statusNames;

export type TripOutcome = 'Completed' | 'Incomplete' | 'Not ended';

export interface ReportRider {
  name: string;
  status: RiderStatus;
  /** When the status was set, in ms. */
  at: number | null;
}

export interface ReportTrip {
  key: string;
  /** `yyyy-mm-dd`. */
  date: string;
  van: string;
  direction: 'Morning' | 'Afternoon';
  outcome: TripOutcome;
  riders: ReportRider[];
}

export function statusText(status: RiderStatus): string {
  return statusNames[status];
}

export function countRiders(riders: ReportRider[], status: RiderStatus): number {
  return riders.filter((rider) => rider.status === status).length;
}

function isStatus(value: unknown): value is RiderStatus {
  return typeof value === 'string' && Object.hasOwn(statusNames, value);
}

function parseRiders(value: unknown): ReportRider[] {
  return records(value)
    .flatMap(([, record]) => {
      const status = record['status'];
      if (!isStatus(status)) return [];
      const at = typeof record['at'] === 'number' ? record['at'] : null;
      return [{ name: text(record['name']) ?? '', status, at }];
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Reads one van's `trips`. Unreadable records are left out. */
export function parseTrips(value: unknown, van: string): ReportTrip[] {
  return records(value).flatMap(([key, record]): ReportTrip[] => {
    const direction = record['direction'];
    if (direction !== 'morning' && direction !== 'afternoon') return [];
    return [
      {
        key,
        van,
        date: text(record['date']) ?? '',
        direction: direction === 'morning' ? 'Morning' : 'Afternoon',
        outcome: !record['endedAt']
          ? 'Not ended'
          : record['completed'] === true
            ? 'Completed'
            : 'Incomplete',
        riders: parseRiders(record['riders']),
      },
    ];
  });
}

/** Newest first: trip keys sort by when the trip started. */
export function newestFirst(trips: ReportTrip[]): ReportTrip[] {
  return [...trips].sort((a, b) => b.key.localeCompare(a.key));
}

export function summarize(trips: ReportTrip[]) {
  const riders = trips.flatMap((trip) => trip.riders);
  return {
    trips: trips.length,
    completed: trips.filter((trip) => trip.outcome === 'Completed').length,
    travelled: countRiders(riders, 'travelled'),
    noShow: countRiders(riders, 'noShow'),
    notTravelling: countRiders(riders, 'notTravelling'),
  };
}

function csvCell(value: string): string {
  // A spreadsheet would run a cell starting like this as a formula
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** The time of day the driver marked a rider, empty when they did not. */
export function markTime(rider: ReportRider): string {
  const marked =
    rider.status === 'travelled' || rider.status === 'noShow' || rider.status === 'skipped';
  if (!marked || rider.at === null) return '';
  const time = new Date(rider.at);
  const two = (part: number) => `${part}`.padStart(2, '0');
  return `${two(time.getHours())}:${two(time.getMinutes())}`;
}

/** One line per rider per trip; a trip without riders still has its line. */
export function reportCsv(trips: ReportTrip[]): string {
  const header = ['Date', 'Van', 'Trip', 'Trip status', 'Passenger', 'Status', 'Time'];
  const lines = trips.flatMap((trip) => {
    const start = [trip.date, trip.van, trip.direction, trip.outcome];
    if (!trip.riders.length) return [[...start, '', '', '']];
    return trip.riders.map((rider) => [
      ...start,
      rider.name,
      statusText(rider.status),
      markTime(rider),
    ]);
  });
  return [header, ...lines].map((line) => line.map(csvCell).join(',')).join('\r\n');
}

/** `yyyy-mm-dd` on this computer's calendar. */
export function isoDate(date: Date): string {
  const two = (part: number) => `${part}`.padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}
