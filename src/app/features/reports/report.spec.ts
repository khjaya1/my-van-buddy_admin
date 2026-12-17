import { newestFirst, parseTrips, reportCsv, summarize } from './report';

const trips = parseTrips(
  {
    '2026-01-05_1': {
      date: '2026-01-05',
      direction: 'morning',
      endedAt: 2,
      completed: true,
      riders: {
        b: { name: '=Bee, B', status: 'noShow' },
        a: { name: 'Ann', status: 'travelled' },
        c: { name: 'Cid', status: 'unknown' },
      },
    },
    '2026-01-06_2': { date: '2026-01-06', direction: 'afternoon' },
    broken: { date: '2026-01-06' },
  },
  'AB-1234',
);

describe('reports', () => {
  it('reads trips and leaves out what it cannot read', () => {
    expect(trips.map((trip) => [trip.direction, trip.outcome])).toEqual([
      ['Morning', 'Completed'],
      ['Afternoon', 'Not ended'],
    ]);
    expect(trips[0].riders.map((rider) => rider.status)).toEqual(['noShow', 'travelled']);
    expect(newestFirst(trips)[0].date).toBe('2026-01-06');
  });

  it('adds up the trips', () => {
    expect(summarize(trips)).toEqual({
      trips: 2,
      completed: 1,
      travelled: 1,
      noShow: 1,
      notTravelling: 0,
    });
  });

  it('writes CSV that a spreadsheet cannot run', () => {
    const lines = reportCsv(trips).split('\r\n');
    expect(lines[0]).toBe('Date,Van,Trip,Trip status,Passenger,Status,Time');
    expect(lines[1]).toBe('2026-01-05,AB-1234,Morning,Completed,"\'=Bee, B",Did not appear,');
    expect(lines[3]).toBe('2026-01-06,AB-1234,Afternoon,Not ended,,,');
  });
});
