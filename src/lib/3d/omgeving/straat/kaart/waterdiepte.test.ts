import { expect, test } from 'vitest';
import type { Punt } from '../../../spoor/spoorpad';
import { zoekRanden } from '../randen';
import type { Gronddeel } from '../typen';
import { maakWaterdiepte } from './waterdiepte';

const DELFT = { lat: 52.00667, lng: 4.35639 };
const blok = (x: number, z: number, maat: number): Punt[] => [[x, z], [x + maat, z], [x + maat, z + maat], [x, z + maat]];

test('alleen het water rond het station van Delft ligt dieper; ander water houdt het gewone peil', () => {
  const diepte = maakWaterdiepte(DELFT);
  expect(diepte([blok(-120, -330, 60)])).toBe(2.25);
  expect(diepte([blok(900, 900, 60)])).toBeUndefined();
  // Een eiland is geen water.
  expect(diepte([blok(-120, -330, 60), blok(-119.5, -329.5, 59)])).toBeUndefined();
});

test('waar diep en gewoon water elkaar raken komt een rand van het ene peil tot het andere', () => {
  const water = (x: number, diepte?: number): Gronddeel => ({ soort: 'water', peil: 'water', ringen: [blok(x, 0, 10)], diepte });
  expect(zoekRanden([water(0, 2.25), water(10)], 100)).toEqual([expect.objectContaining({ onder: -2.25, boven: -1.6 })]);
  expect(zoekRanden([water(0), water(10)], 100)).toEqual([]);
});
