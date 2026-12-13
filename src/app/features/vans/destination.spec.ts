import { addWrites, eveningList, moveWrites, parseDestinations, removeWrites } from './destination';

const stored = (order: number, eveningOrder?: number) => ({
  label: 'x',
  lat: 1,
  lng: 2,
  kind: 'school',
  order,
  eveningOrder,
});
const unset = parseDestinations({ b: stored(2), a: stored(1) });
const set = parseDestinations({ a: stored(1, 1), b: stored(2, 2) });
const names = (list: { id: string }[]) => list.map((entry) => entry.id);

describe('destinations', () => {
  it('parses in morning order and skips entries without a position', () => {
    expect(names(unset)).toEqual(['a', 'b']);
    expect(parseDestinations({ c: { label: 'no pin' } })).toEqual([]);
  });

  it('reverses the morning for the evening until it is set', () => {
    expect(names(eveningList(unset))).toEqual(['b', 'a']);
    expect(names(eveningList(set))).toEqual(['a', 'b']);
  });

  it('changes one trip and keeps the other', () => {
    expect(moveWrites(unset, 'morning', 'b', -1)).toEqual({
      'destinations/b/order': 1,
      'destinations/a/order': 2,
      'destinations/b/eveningOrder': 1,
      'destinations/a/eveningOrder': 2,
    });
    expect(moveWrites(set, 'evening', 'a', -1)).toEqual({});
  });

  it('adds last in the morning and first in the evening', () => {
    const details = { label: 'New', kind: 'office' as const, lat: 3, lng: 4 };
    expect(addWrites(set, 'c', details)).toEqual({
      'destinations/a/order': 1,
      'destinations/b/order': 2,
      'destinations/a/eveningOrder': 2,
      'destinations/b/eveningOrder': 3,
      'destinations/c': { ...details, order: 3, eveningOrder: 1 },
    });
  });

  it('closes the gap when one is removed', () => {
    expect(removeWrites(set, 'a')).toEqual({
      'destinations/b/order': 1,
      'destinations/b/eveningOrder': 1,
      'destinations/a': null,
    });
  });
});
