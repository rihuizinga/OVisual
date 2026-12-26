import { expect, test } from 'vitest';
import type { Gronddeel, Peil } from '../typen';
import { zoekGevelranden } from './gevelranden';
import { maakZoeker } from './zoekGrond';

const vak = (peil: Peil, x: number, z: number, breed: number, diep: number): Gronddeel =>
  ({ soort: 'stoeptegel', peil, ringen: [[[x, z], [x + breed, z], [x + breed, z + diep], [x, z + diep]]] });

test('alleen de gevel aan straat telt, en die wijst van het huis af, hoe de kaart de rand ook rondloopt', () => {
  const [huis, buurhuis] = [vak('voet', 0, 0, 6, 8), vak('voet', 6, 0, 6, 8)];
  buurhuis.ringen[0]!.reverse();
  const delen = [huis, buurhuis, vak('hoog', 0, -3, 12, 3), vak('water', 0, 8, 12, 5)];
  const randen = zoekGevelranden(delen, maakZoeker(delen));
  expect(randen).toHaveLength(2);
  for (const { a, b, buiten } of randen) {
    expect([a[1], b[1]]).toEqual([0, 0]);
    expect(buiten[0]).toBeCloseTo(0);
    expect(buiten[1]).toBeCloseTo(-1);
  }
});
