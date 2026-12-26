import { expect, test } from 'vitest';
import type { Loper, RustigeNavigatie } from '../../navigatie';
import type { Plaats, Vloer } from '../../wereld/typen';
import { blijfErbuiten } from './losmaken';

const HAL: Plaats = { x: 0, y: 0, z: 0 };
const IN_POORTJE: Plaats = { x: 1, y: 0, z: 0 };

/** Een hal met ernaast een poortje, dat open of dicht is. */
const maakHal = (open: boolean, ruimte = true) => ({
  stap: (van: Plaats, x: number, z: number) => (ruimte ? { ...van, x: van.x + x, z: van.z + z } : van),
  vloerBij: ({ x }: Plaats) => (x < 0.5 ? { soort: 'hal' } : open ? { soort: 'deur', poort: {} } : null) as Vloer | null,
}) as unknown as RustigeNavigatie;
const maakLoper = (fase?: 'rij' | 'door') => ({ plek: IN_POORTJE, lift: null, poort: fase ? { fase } : null }) as unknown as Loper;

test.each([true, false])('niemand komt in het poortje van een ander, maar loopt erlangs (open: %s)', (open) => {
  const loper = maakLoper();
  blijfErbuiten(loper, HAL, maakHal(open));
  expect(maakHal(open).vloerBij(loper.plek)?.soort).toBe('hal');
  expect(Math.hypot(loper.plek.x, loper.plek.z)).toBeGreaterThan(0.7);
});

test.each([true, false])('is er geen ruimte ernaast, dan wacht je voor het poortje (open: %s)', (open) => {
  const loper = maakLoper();
  blijfErbuiten(loper, HAL, maakHal(open, false));
  expect(loper.plek).toBe(HAL);
});

test('wie zelf aan de beurt is, loopt gewoon door', () => {
  const loper = maakLoper('door');
  blijfErbuiten(loper, HAL, maakHal(true));
  expect(loper.plek).toBe(IN_POORTJE);
});
