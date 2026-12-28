import { expect, test } from 'vitest';
import { STIL } from '../bediening';
import type { Kijker } from '../spel/kijker';
import { maakSpeler, type Spelerwereld } from '../speler';
import type { Navigatie, Stand } from '../typen';
import { BEGIN_M } from '../zoom';
import { landingsbeeld, maakLanding } from './landing';

const PLEK: Stand = { x: 12, y: 0.4, z: -30, hoek: 2.5 };

function opzet(mag = true) {
  let zoom = BEGIN_M;
  const kijk = { hoek: PLEK.hoek, helling: 0.16 };
  const kijker = { kijk, zoom: () => zoom, zetZoom: (nieuw: number) => void (zoom = nieuw), las() {}, richtLicht() {} };
  const speler = maakSpeler(PLEK);
  const landing = maakLanding({ kijker: kijker as unknown as Kijker, speler }, () => mag);
  const navigatie = { vloerBij: () => null, stap: (van) => van } as Partial<Navigatie> as Navigatie;
  const wereld: Spelerwereld = { navigatie, landing: landing.doel, zweefhoogte: 45 };
  /** Seconden tot je staat. */
  function land(hoogstens = 20): number {
    for (let sec = 0; sec < hoogstens; sec += 0.05) {
      landing.ververs(0.05);
      if (!landing.bezig()) return sec;
      speler.ververs(0.05, STIL, kijk.hoek, zoom, wereld);
    }
    return Infinity;
  }
  return { landing, speler, kijk, land, zoom: () => zoom };
}

test('je begint hoog, met het noorden boven, en komt nooit weer omhoog', () => {
  expect(landingsbeeld(0, 2.5).hoek).toBeCloseTo(0);
  expect(landingsbeeld(1, 2.5).hoek).toBe(2.5);
  const zooms = Array.from({ length: 21 }, (_, i) => landingsbeeld(i / 20, 2.5).zoom);
  expect(zooms).toEqual([...zooms].sort((a, b) => b - a));
});

test('je landt binnen acht tellen precies op je beginplek, met je gezicht de goede kant op', () => {
  const { landing, speler, land, zoom } = opzet();
  landing.hang();
  expect(speler.stand().y).toBeGreaterThan(300);
  landing.daal();
  expect(land()).toBeLessThan(8);
  expect(speler.bezig()).toBe('lopen');
  const stand = speler.stand();
  for (const as of ['x', 'y', 'z', 'hoek'] as const) expect(stand[as]).toBeCloseTo(PLEK[as]);
  expect(zoom()).toBeCloseTo(BEGIN_M);
});

test('achter het laadscherm blijf je hangen', () => {
  const { landing, land } = opzet();
  landing.hang();
  expect(land(12)).toBe(Infinity);
});

test('een tik laat je sneller landen, en daarna doet een tik weer gewoon wat hij deed', () => {
  const { landing, speler, land } = opzet();
  landing.hang();
  landing.daal();
  expect(landing.haast()).toBe(true);
  expect(land()).toBeLessThan(3);
  expect(speler.stand().y).toBeCloseTo(PLEK.y);
  expect(landing.haast()).toBe(false);
});

test('ga je halverwege weg, dan sta je meteen op je plek', () => {
  const { landing, speler, land, kijk } = opzet();
  landing.hang();
  landing.daal();
  land(2);
  landing.maakAf();
  expect(speler.stand()).toMatchObject(PLEK);
  expect(kijk.hoek).toBe(PLEK.hoek);
  expect(landing.bezig()).toBe(false);
});

test('wie om weinig beweging vraagt, begint gewoon op de grond', () => {
  const { landing, speler } = opzet(false);
  landing.hang();
  expect(landing.bezig()).toBe(false);
  expect(speler.stand()).toMatchObject(PLEK);
});
