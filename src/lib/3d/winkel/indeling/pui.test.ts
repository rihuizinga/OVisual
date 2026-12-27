import { expect, test } from 'vitest';
import { vastToeval } from '@/lib/winkel/test/hulp';
import { maakIndeling } from '.';
import { ervoor, VOUW_M } from './pui';

const VRIJ_M = 0.3;

test.each([
  ['supermarkt', 9.84, 6], ['koffie', 11.84, 6], ['grill', 6.84, 4.2],
] as const)('de glazen pui van een %s laat de doorgang vrij', (soort, breed, diep) => {
  const { pui, hindernissen, plekken } = maakIndeling({ soort, breed, diep, hoog: 2.85 }, vastToeval());
  expect((pui!.deur - VOUW_M) * 2).toBeGreaterThan(1.8);
  const voor = hindernissen.filter(({ vlak, tot }) => tot > 2 && vlak.some(([, z]) => z > -0.1));
  // Midden door de deur kun je er altijd langs, en ernaast is het dicht.
  const raakt = (x: number) => voor.some(({ vlak }) => {
    const xs = vlak.map(([a]) => a);
    return x + VRIJ_M > Math.min(...xs) && x - VRIJ_M < Math.max(...xs);
  });
  expect([plekken.binnen.x, plekken.buiten.x, 0].filter(raakt)).toEqual([]);
  expect([-breed / 2 + 0.5, breed / 2 - 0.5].every(raakt)).toBe(true);
  // Bloemen staan buiten naast de deur, niet ervoor.
  for (const { vlak } of ervoor(pui!)) expect(vlak.every(([x, z]) => Math.abs(x) > pui!.deur && z > 0)).toBe(true);
});

test('een smalle winkel houdt zijn open voorkant', () => {
  expect(maakIndeling({ soort: 'supermarkt', breed: 6, diep: 6, hoog: 2.85 }, vastToeval()).pui).toBeNull();
});
