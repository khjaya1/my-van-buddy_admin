import {
  accountText,
  addRiderWrites,
  fullTrips,
  moveRiderWrites,
  parseFee,
  parseRiders,
  removeRiderWrites,
  seatsText,
} from './rider';

const riders = parseRiders({
  b: { name: 'B', accountUid: 'p', order: 2, morning: true, afternoon: false },
  a: { name: 'A', accountUid: 'p', order: 1, morning: true, afternoon: true },
});
const details = { name: 'C', destinationId: 's', morning: true, afternoon: true, home: null };

describe('riders', () => {
  it('parses in pickup order and counts seats for each trip', () => {
    expect(riders.map((rider) => rider.id)).toEqual(['a', 'b']);
    expect(seatsText(riders, 2)).toBe('Morning 2 of 2 (full), afternoon 1 of 2');
  });

  it('finds the trips without a seat', () => {
    expect(fullTrips(riders, 2, { morning: true, afternoon: true })).toEqual(['morning']);
    expect(fullTrips(riders, 2, { morning: true, afternoon: true }, 'a')).toEqual([]);
    expect(fullTrips(riders, null, { morning: true, afternoon: true })).toEqual([]);
  });

  it('links a new account but leaves an existing link alone', () => {
    expect(addRiderWrites('v', 'c', riders, details, 'q', false)).toEqual({
      'passengers/v/c': { ...details, accountUid: 'q', order: 3 },
      'access/q/v': true,
    });
    expect(addRiderWrites('v', 'c', riders, details, 'p', true)).not.toHaveProperty(['access/p/v']);
  });

  it('unlinks the account with its last rider only', () => {
    expect(removeRiderWrites('v', riders, riders[0])).toEqual({ 'passengers/v/a': null });
    expect(removeRiderWrites('v', [riders[0]], riders[0])).toEqual({
      'passengers/v/a': null,
      'access/p/v': null,
    });
  });

  it('removes an old record that has no account', () => {
    const [old] = parseRiders({ u: { name: 'Old' } });
    expect(removeRiderWrites('v', [old], old)).toEqual({ 'passengers/v/u': null });
  });

  it('changes the pickup order', () => {
    expect(moveRiderWrites('v', riders, 'b', -1)).toEqual({
      'passengers/v/b/order': 1,
      'passengers/v/a/order': 2,
    });
  });
});

describe('accountText', () => {
  const account = { name: 'Test Person', phone: '+94710000000' };

  it('shows Self when the rider holds the account', () => {
    expect(accountText(' test  person ', account)).toBe('Self, +94710000000');
  });

  it('names the account holder for a child', () => {
    expect(accountText('Test Child', account)).toBe('Test Person, +94710000000');
  });
});

describe('parseFee', () => {
  it('takes whole rupees only', () => {
    expect(parseFee(' 2,500 ')).toBe(2500);
    expect(parseFee('0')).toBe(0);
    const refused = ['', '-1', '2500.50', '2500,00', '12,50', '1000001'];
    expect(refused.map(parseFee).filter((fee) => fee !== null)).toEqual([]);
  });
});
