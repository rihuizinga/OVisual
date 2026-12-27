import { expect, test, vi } from 'vitest';
import { maakNavigatie } from '../../navigatie';
import type { Punt } from '../../spoor/spoorpad';
import type { Bedienbaar, Plaats, Stand } from '../typen';
import { kiesDing } from './kiesDing';
import { maakGebruik } from './maakGebruik';

const vak = (x0: number, z0: number, x1: number, z1: number): Punt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** Een kade tot z = 0 met water erachter, en aan de overkant vanaf z = 1 weer een kade. Rechts, op x = 5, staat een muur. */
const navigatie = maakNavigatie({
  vloeren: [
    { id: 'kade', soort: 'straat', vlak: vak(-10, -10, 10, 0), hoogte: () => 0 },
    { id: 'overkant', soort: 'straat', vlak: vak(-10, 1, 10, 10), hoogte: () => 0 },
  ],
  hindernissen: [{ vlak: vak(5, -10, 5.2, 0), van: 0, tot: 3 }],
});

/** Een fiets waar je volgens `sta` boven het water voor moet staan. */
const fiets = (plek: Plaats, los = true): Bedienbaar => ({
  id: 'fiets', naam: 'Fiets', bereik: 2.4, plek: () => plek, sta: () => ({ ...plek, z: 0.6, hoek: 0 }),
  ...(los && { vanElkeKant: () => true }), handelingen: () => [{ id: 'pak', naam: 'Fiets pakken', doe }],
});
const doe = vi.fn();
const bij = (ding: Bedienbaar, ik: Plaats) => kiesDing([ding], { ...ik, hoek: 0 }, navigatie, null);

test('een fiets langs het water pak je van elke kant op de kade, zonder te lopen', () => {
  const plek = { x: 0, y: 0.9, z: -0.4 };
  for (const [dx, dz] of [[-1.4, 0], [1.4, 0], [0, -1.4], [1, -1]] as const) {
    const ik: Stand = { x: plek.x + dx, y: 0, z: plek.z + dz, hoek: 0 };
    expect(bij(fiets(plek), ik)?.id, `${dx} ${dz}`).toBe('fiets');
    const loop = vi.fn();
    const speler = { stand: () => ik, bezig: () => 'lopen' as const, onderweg: () => false, kijkNaar: () => undefined };
    const gebruik = maakGebruik({
      dingen: () => [fiets(plek)], tas: () => [], speler, navigatie, loop, bijGebruik: () => {}, bijBericht: () => {},
    });
    gebruik.ververs(1, 0);
    doe.mockClear();
    gebruik.doe('pak');
    expect(doe).toHaveBeenCalledOnce();
    expect(loop).not.toHaveBeenCalled();
  }
});

test('niet over het water, niet door een muur en niet van te ver', () => {
  expect(bij(fiets({ x: 0, y: 0.9, z: -0.4 }), { x: 0, y: 0, z: 1.2 })).toBeNull();
  expect(bij(fiets({ x: 5.5, y: 0.9, z: -4 }), { x: 4.6, y: 0, z: -4 })).toBeNull();
  expect(bij(fiets({ x: 0, y: 0.9, z: -0.4 }), { x: 2.2, y: 0, z: -0.4 })).toBeNull();
});

test('wat vast zit, vraagt nog steeds om zijn eigen plek', () => {
  const plek = { x: 0, y: 0.9, z: -0.4 };
  expect(bij(fiets(plek, false), { x: 1.4, y: 0, z: -0.4 })).toBeNull();
  const kast = { ...fiets(plek, false), sta: () => ({ x: 0, y: 0, z: -1.4, hoek: 0 }) };
  expect(bij(kast, { x: 0.2, y: 0, z: -1.4 })?.id).toBe('fiets');
});
