import { expect, it } from 'vitest';
import { beginRoute, maakDrukte, maakNavigatie, volgRoute, type Lift } from '../index';
import { delftseLift, NIVEAUS, plek } from './delftseLift';

const SEC = 0.05;
const OPEN_SEC = 4;
/** Schouder langs schouder in een deur mag even; dichterbij loop je door elkaar heen. Dezelfde maat als bij de reizigers. */
const RAAKT_M = 0.33;

/**
 * Iemand wacht boven op de lift. Na vier seconden gaat de deur open en staat de speler in de cabine.
 * `langs` zegt hoe ver de speler naar buiten is, een aantal seconden nadat de deur openging.
 */
function speel(langs: (sec: number) => number) {
  let t = 0;
  const lift: Lift = { id: 'a', niveaus: NIVEAUS, hoogte: () => 0, roep: () => {}, open: (niveau) => niveau === 0 && t >= OPEN_SEC };
  const navigatie = maakNavigatie(delftseLift(lift.open));
  const mens = beginRoute(plek(4, 0.5, 0), navigatie.route(plek(4, 0.5, 0), plek(-4, 0, -9), { zonderTrappen: true })!);
  const drukte = maakDrukte();
  let [dichtst, erin] = [Infinity, Infinity];
  for (; t < 20 && erin === Infinity; t += SEC) {
    const [was, nu] = [plek(langs(t - SEC - OPEN_SEC), 0, 0), plek(langs(t - OPEN_SEC), 0, 0)];
    const speler = { plek: nu, vx: (nu.x - was.x) / SEC, vz: (nu.z - was.z) / SEC };
    drukte.zet([mens, speler]);
    volgRoute(navigatie, mens, SEC, drukte, [lift]);
    dichtst = Math.min(dichtst, Math.hypot(mens.plek.x - nu.x, mens.plek.z - nu.z));
    if (navigatie.vloerBij(mens.plek)?.soort === 'lift') erin = t - OPEN_SEC;
  }
  return { dichtst, erin };
}

const WACHT_SEC = [0, 0.25, 0.5, 1, 1.5, 2, 2.25, 2.5];

it.each(WACHT_SEC)('laat de speler eerst uit de lift komen, ook als die pas na %d seconden gaat lopen', (wacht) => {
  const { dichtst, erin } = speel((sec) => Math.min(6, Math.max(0, sec - wacht) * 1.35));
  expect(dichtst).toBeGreaterThan(RAAKT_M);
  expect(erin).toBeLessThan(8);
});

it('stapt gewoon in als de speler blijft staan om mee te gaan', () => {
  expect(speel(() => 0).erin).toBeLessThan(6);
});
