import { expect, test } from 'vitest';
import { maakNavigatie } from '../../navigatie';
import type { Lift } from '../../station/typen';
import { maakLiftverkeer } from '../../station/verticaal/liftverkeer';
import { STIL } from '../bediening';
import { maakSpeler } from '../speler';
import type { Vloer } from '../typen';
import { maakLiftdienst } from './liftdienst';

const NIVEAUS = [0, -4, -9];
const vak = (a: number, b: number, c: number, d: number): Vloer['vlak'] => [[a, b], [c, b], [c, d], [a, d]];
const vloer = (id: string, soort: Vloer['soort'], y: number, vlak: Vloer['vlak']): Vloer => ({ id, soort, hoogte: () => y, vlak });

function bouw() {
  const verkeer = maakLiftverkeer(NIVEAUS);
  const lift: Lift = {
    id: 'a', x: 0, y: 0, z: 0, niveaus: NIVEAUS,
    roep: verkeer.roep, hoogte: verkeer.hoogte, open: (i) => verkeer.opening(i) > 0.8,
  };
  const vloeren = NIVEAUS.flatMap((y, i) => [
    vloer(`v${i}`, 'hal', y, vak(1, -4, 9, 4)),
    vloer(`lift:a:${i}`, 'lift', y, vak(-1, -1, 1, 1)), vloer(`d${i}`, 'deur', y, vak(0.6, -0.6, 1.4, 0.6)),
  ]);
  return { verkeer, navigatie: maakNavigatie({ vloeren }), liften: maakLiftdienst([lift]) };
}

test('wacht op de lift, rijdt mee met de cabine en stapt beneden uit', () => {
  const { verkeer, navigatie, liften } = bouw();
  verkeer.roep(1);
  for (let t = 0; t < 12; t += 0.05) verkeer.ververs(0.05);
  expect(verkeer.hoogte()).toBeLessThan(-1);
  const speler = maakSpeler({ x: 6, y: 0, z: 0, hoek: 0 });
  speler.volg(navigatie.route(speler.stand(), { x: 6, y: -9, z: 0 }, { zonderTrappen: true })!);
  let uitDePas = 0;
  for (let t = 0; t < 90 && speler.onderweg(); t += 0.05) {
    speler.ververs(0.05, STIL, 0, 5, { navigatie, liften, landing: () => null, zweefhoogte: 40 });
    verkeer.ververs(0.05);
    const { x, y } = speler.stand();
    if (Math.abs(x) < 0.9) uitDePas = Math.max(uitDePas, Math.abs(y - verkeer.hoogte()));
  }
  expect(speler.stand().y).toBeCloseTo(-9);
  expect(speler.stand().x).toBeGreaterThan(5);
  expect(uitDePas).toBeLessThan(0.1);
});

test('loopt niet een lege schacht in', () => {
  const { verkeer, navigatie, liften } = bouw();
  verkeer.roep(2);
  for (let t = 0; t < 12; t += 0.05) verkeer.ververs(0.05);
  const vooruit = { opzij: 0, vooruit: 1, rennen: false };
  const speler = maakSpeler({ x: 3, y: 0, z: 0, hoek: -Math.PI / 2 });
  for (let t = 0; t < 4; t += 0.05) {
    speler.ververs(0.05, vooruit, -Math.PI / 2, 5, { navigatie, liften, landing: () => null, zweefhoogte: 40 });
  }
  expect(speler.stand().x).toBeGreaterThan(1);
  expect(speler.stand().y).toBe(0);
});
