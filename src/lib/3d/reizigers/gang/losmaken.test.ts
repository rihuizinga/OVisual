import { expect, test, vi } from 'vitest';
import { beginRoute, maakDrukte, type Loper, type RustigeNavigatie } from '../../navigatie';
import type { Plaats, Vloer } from '../../wereld/typen';
import { blijfErbuiten, loopRoute } from './losmaken';
import { houdAfstand } from './ruimte';
import type { Loopwereld } from './lopen';
import type { Reiziger } from '../typen';
import { maakDelft, MIDDAG, zetKlok } from '../../winkel/station/test/delfthulp';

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

test('wie tussen een bankje en iemand die zit klem loopt, komt los', () => {
  // Gemeten op station Delft: hier bleef iemand twintig seconden tegen de benen van een ander lopen.
  zetKlok(MIDDAG);
  const { navigatie, opruimen } = maakDelft(1);
  const [zit, doel, ver]: Plaats[] = [{ x: 29.99, y: 0, z: -102.14 }, { x: 28.29, y: 0, z: -105.16 }, { x: 0, y: 0, z: 0 }];
  const drukte = maakDrukte();
  drukte.zet([{ plek: zit!, vx: 0, vz: 0 }]);
  const wereld = { navigatie, drukte, liften: [], poortjes: { poorten: undefined } } as unknown as Loopwereld;
  const vast: string[] = [];
  for (const tempo of [1.1, 1.3, 1.5]) {
    for (const x of [30.05, 30.15, 30.25, 30.35]) {
      const begin = { x, y: 0, z: -101.7 };
      const loper = beginRoute(begin, [begin, doel!], tempo, 0);
      for (let sec = 0; sec < 9; sec += 0.1) {
        loopRoute(loper, 0.1, wereld);
        houdAfstand({ zit: 0, loper, gezelschap: null } as unknown as Reiziger, drukte, { plek: ver!, vx: 0, vz: 0 }, navigatie);
      }
      if (Math.hypot(loper.plek.x - doel!.x, loper.plek.z - doel!.z) > 2.5) vast.push(`vanaf ${x} met ${tempo} m/s`);
    }
  }
  expect(vast).toEqual([]);
  opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
});
