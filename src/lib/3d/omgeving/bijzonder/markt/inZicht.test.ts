import { afterEach, expect, test } from 'vitest';
import * as oudStation from '../oudstation/maten';
import { maakStadszicht } from './inZicht';
import * as kerk from './kerk/maten';
import { PLEKKEN, ZWERM } from './leven/duifstand';
import { MIDDEN_MARKT, naarMidden } from './neerzetten';

const DELFT = { lat: 52.0069, lng: 4.3566 };
const [WINTER, ZOMER] = ['2026-12-28T13:00:00+01:00', '2026-07-01T13:00:00+02:00'].map((dag) => Date.parse(dag));
const zicht = maakStadszicht(DELFT);
const op = (bij: Parameters<typeof naarMidden>[0], x: number, z: number) => {
  const [a, b] = naarMidden(bij, DELFT)(x, z);
  return { x: a, z: b };
};

afterEach(() => void (ZWERM.wakker = false));

test('voor de kerk zie je de kerk en Hugo de Groot, bij het oude station alleen dat', () => {
  expect(zicht(op(kerk, -5, 36), ZOMER)).toEqual(expect.arrayContaining(['nieuweKerk', 'hugo']));
  expect(zicht(op({ PLEK: oudStation.HOEK, KIJKT_NAAR: 0 }, 0, 0), ZOMER)).toEqual(['oudStation']);
});

test('over de kerstboom praat je alleen als die er staat', () => {
  const overal = Array.from({ length: 30 }, (_, i) => op(MIDDEN_MARKT, (i % 6) * 12 - 30, Math.floor(i / 6) * 12 - 24));
  const ziet = (nu: number) => overal.some((plek) => zicht(plek, nu).includes('kerstboom'));
  expect(ziet(WINTER!)).toBe(true);
  expect(ziet(ZOMER!)).toBe(false);
});

test('over duiven praat je alleen bij duiven die wakker zijn', () => {
  const bij = op(MIDDEN_MARKT, ...PLEKKEN[ZWERM.plek[0]!]!);
  expect(zicht(bij, ZOMER)).not.toContain('duiven');
  ZWERM.wakker = true;
  expect(zicht(bij, ZOMER)).toContain('duiven');
  expect(zicht({ x: bij.x + 60, z: bij.z }, ZOMER)).not.toContain('duiven');
});

test('ver van Delft zie je niets van Delft', () => {
  expect(maakStadszicht({ lat: 52.38, lng: 4.9 })({ x: 0, z: 0 }, WINTER)).toEqual([]);
});
