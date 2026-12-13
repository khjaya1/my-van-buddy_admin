import { newVanWrites, normalizePlate, parseVans, plateTaken, seatsText } from './van';

describe('vans', () => {
  it('parses database values', () => {
    expect(parseVans({ v1: { orgId: 'o', plate: 'AB-1234' }, junk: 'x' })).toEqual([
      {
        id: 'v1',
        orgId: 'o',
        plate: 'AB-1234',
        name: '',
        driverUid: null,
        maxPassengers: null,
        start: null,
        destinations: [],
      },
    ]);
    expect(parseVans(null)).toEqual([]);
  });

  it('describes the seats', () => {
    expect(seatsText(3, 12)).toBe('3 of 12 seats taken');
    expect(seatsText(12, 12)).toContain('full');
    expect(seatsText(13, 12)).toContain('over the limit');
    expect(seatsText(2, null)).toContain('no limit');
  });

  it('tidies and checks plates', () => {
    expect(normalizePlate('  wp  ab-1234 ')).toBe('WP AB-1234');
    for (const input of ['', 'ABC', '1', 'AB#1234']) {
      expect(normalizePlate(input), input).toBeNull();
    }
  });

  it('spots the same plate written differently', () => {
    const vans = parseVans({ v1: { plate: 'WP AB-1234' } });
    expect(plateTaken(vans, 'wpab1234')).toBe(true);
    expect(plateTaken(vans, 'WP AB-1234', 'v1')).toBe(false);
  });

  it('writes a hidden organisation with a single-owner van', () => {
    const van = { plate: 'AB-1234', name: '', owner: { ownerName: 'Sam' } };
    expect(newVanWrites(van, 'v', 'o')).toEqual({
      'orgs/o': { name: 'Sam', type: 'independent' },
      'vans/v': { orgId: 'o', plate: 'AB-1234', name: 'AB-1234' },
    });
  });

  it('writes only the van for an existing organisation', () => {
    const van = { plate: 'AB-1234', name: 'Blue', owner: { orgId: 'acme' } };
    expect(newVanWrites(van, 'v', 'unused')).toEqual({
      'vans/v': { orgId: 'acme', plate: 'AB-1234', name: 'Blue' },
    });
  });
});
