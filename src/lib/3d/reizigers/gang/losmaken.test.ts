import { expect, test } from 'vitest';
import type { Loper, RustigeNavigatie } from '../../navigatie';
import type { Plaats, Vloer } from '../../wereld/typen';
import { blijfErbuiten } from './losmaken';

const HAL: Plaats = { x: 0, y: 0, z: 0 };
const IN_POORTJE: Plaats = { x: 1, y: 0, z: 0 };

/** Een hal met ernaast een poortje, dat open of dicht is. */
const maakHal = (open: boolean) => ({
  vloerBij: ({ x }: Plaats) => (x < 0.5 ? { soort: 'hal' } : open ? { soort: 'deur', poort: {} } : null) as Vloer | null,
  stap: ({ x, y, z }: Plaats, dx: number, dz: number) => ({ x: x + dx, y, z: z + dz }),
}) as unknown as RustigeNavigatie;
const maakLoper = (fase?: 'rij' | 'door') => ({ plek: IN_POORTJE, lift: null, poort: fase ? { fase } : null }) as unknown as Loper;

test.each([true, false])('niemand blijft in het poortje van een ander staan (open: %s)', (open) => {
  const loper = maakLoper();
  const hal = maakHal(open);
  blijfErbuiten(loper, HAL, hal);
  expect(hal.vloerBij(loper.plek)?.soort).toBe('hal');
});

test('wie zelf aan de beurt is, loopt gewoon door', () => {
  const loper = maakLoper('door');
  blijfErbuiten(loper, HAL, maakHal(true));
  expect(loper.plek).toBe(IN_POORTJE);
});
