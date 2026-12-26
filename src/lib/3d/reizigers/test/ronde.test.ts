import { expect, test } from 'vitest';
import { maakRonde } from '../ronde';
import type { Reiziger } from '../typen';

type Opzet = Parameters<typeof maakRonde>[0];
const HIER = { x: 0, y: 0, z: 0 };

test('een voetstap telt één beeld mee: anders hoor je hem steeds opnieuw', () => {
  const stappers: Reiziger[] = [];
  const ronde = maakRonde({
    wereld: {}, leven: {}, speler: {}, zicht: { teken: () => true }, beeld: { stappers, zet: (r: Reiziger) => void stappers.push(r) },
  } as unknown as Opzet);
  // Wie ver weg is en niet aan de beurt, wordt wel getekend.
  const loper = {
    nr: 0, rit: null, achterstand: 0, stapSec: 0, gezelschap: null, loper: { plek: { x: 500, y: 0, z: 0 } },
    houding: { x: 500, y: 0, z: 0 },
  } as unknown as Reiziger;
  for (let beeld = 0; beeld < 3; beeld++) ronde(0, [loper], HIER, HIER);
  expect(stappers).toEqual([loper]);
});
