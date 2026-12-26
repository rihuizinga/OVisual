import { expect, test } from 'vitest';
import { maakNavigatie } from '../navigatie';
import type { Lift } from '../navigatie';
import { maakLiftverkeer } from '../station/verticaal/liftverkeer';
import { STIL } from './bediening';
import { maakSpeler } from './speler';
import type { Vloer } from './typen';

const NIVEAUS = [0, -4, -9];
const vak = (a: number, b: number, c: number, d: number): Vloer['vlak'] => [[a, b], [c, b], [c, d], [a, d]];
const vloer = (id: string, soort: Vloer['soort'], y: number, vlak: Vloer['vlak']): Vloer => ({ id, soort, hoogte: () => y, vlak });

function bouw() {
  const verkeer = maakLiftverkeer(NIVEAUS);
  const lift: Lift = { id: 'a', niveaus: NIVEAUS, roep: verkeer.roep, hoogte: verkeer.hoogte, open: (i) => verkeer.opening(i) > 0.8 };
  const vloeren = NIVEAUS.flatMap((y, i) => [
    vloer(`v${i}`, 'hal', y, vak(1.2, -4, 9, 4)),
    vloer(`lift:a:${i}`, 'lift', y, vak(-1, -1, 1, 1)), vloer(`deur:a:${i}`, 'deur', y, vak(0.6, -0.6, 1.4, 0.6)),
  ]);
  const wereld = { navigatie: maakNavigatie({ vloeren }), liften: [lift], landing: () => null, zweefhoogte: 40 };
  const speel = (speler: ReturnType<typeof maakSpeler>, sec: number, vooruit = 0, hoek = 0, bij = () => {}) => {
    for (let t = 0; t < sec; t += 0.05) {
      speler.ververs(0.05, vooruit ? { opzij: 0, vooruit, rennen: false } : STIL, hoek, 5, wereld);
      verkeer.ververs(0.05);
      bij();
    }
  };
  return { verkeer, ...wereld, speel };
}

test('wacht op de lift, rijdt mee met de cabine en stapt beneden uit', () => {
  const { verkeer, navigatie, speel } = bouw();
  const speler = maakSpeler({ x: 6, y: 0, z: 0, hoek: 0 });
  verkeer.roep(1);
  speel(speler, 12);
  speler.volg(navigatie.route(speler.stand(), { x: 6, y: -9, z: 0 }, { zonderTrappen: true })!, { zonderTrappen: true });
  let uitDePas = 0;
  speel(speler, 90, 0, 0, () => {
    const { x, y } = speler.stand();
    if (Math.abs(x) < 0.9) uitDePas = Math.max(uitDePas, Math.abs(y - verkeer.hoogte()));
  });
  expect(speler.stand().y).toBeCloseTo(-9);
  expect(speler.stand().x).toBeGreaterThan(5);
  expect(uitDePas).toBeLessThan(0.1);
});

test('loopt niet een lege schacht in', () => {
  const { verkeer, speel } = bouw();
  verkeer.roep(2);
  const speler = maakSpeler({ x: 5, y: 0, z: 0, hoek: 0 });
  speel(speler, 14);
  speel(speler, 5, 1, -Math.PI / 2);
  expect(speler.stand().x).toBeGreaterThan(0.9);
  expect(speler.stand().y).toBe(0);
});

test('zelf ingestapt rijd je mee, en je komt er altijd weer uit', () => {
  const { verkeer, liften, speel } = bouw();
  const speler = maakSpeler({ x: 0, y: 0, z: 0, hoek: 0 });
  liften[0]!.roep(2);
  let [laagst, uitDePas] = [0, 0];
  speel(speler, 45, 0, 0, () => {
    const { y } = speler.stand();
    [laagst, uitDePas] = [Math.min(laagst, y), Math.max(uitDePas, Math.abs(y - verkeer.hoogte()))];
  });
  expect(laagst).toBeCloseTo(-9);
  expect(uitDePas).toBeLessThan(0.1);
  speel(speler, 30, 1, Math.PI / 2);
  expect(speler.stand().x).toBeGreaterThan(5);
  expect(NIVEAUS).toContain(speler.stand().y);
});
