import { describe, expect, test } from 'vitest';
import type { Gebaar } from '../../wereld/typen';
import { BOT, BOVENARM, ONDERARM, plekOpArm } from '../vorm/skelet';
import { maakBeweger, type Personagehouding } from './beweger';
import type { Drager } from './hand/drager';
import { plekVan } from './botten';

const drager = (meer: Partial<Drager> = {}): Drager => ({
  schaal: 1,
  hoofd: 1,
  oud: false,
  koffer: false,
  stok: false,
  inHand: 'niets',
  ...meer,
});
const uit = new Float32Array(600);
const TOP = plekOpArm(BOVENARM + ONDERARM + 0.168);

/** Vingertoppen in de wereld. */
const vingertop = (kant: 1 | -1) => plekVan(kant > 0 ? BOT.vingertopR : BOT.vingertopL, TOP[0] * kant, TOP[1], TOP[2]);
const ver = (a: readonly number[], { x, y, z }: { x: number; y: number; z: number }) => Math.hypot(a[0]! - x, a[1]! - y, a[2]! - z);

/** Hoe dicht de rechterhand bij een ding komt terwijl iemand ernaar reikt. */
function dichtst(gebaar: Gebaar, voor: number, hoog: number, opzij: number, wie = drager()) {
  const [x, z, hoek] = [12, -7, 1.1];
  const [s, c] = [Math.sin(hoek), Math.cos(hoek)];
  const reik = { x: x + s * voor + c * opzij, y: 3 + hoog, z: z - c * voor + s * opzij };
  const h: Personagehouding = { x, y: 3, z, hoek, gebaar: 'staan', snelheid: 0, reik };
  const beweger = maakBeweger(0.4);
  beweger.beweeg(h, 0.01, wie, uit, 0);
  h.gebaar = gebaar;
  let best = 9;
  for (let t = 0; t < 1; t += 1 / 60) {
    beweger.beweeg(h, 1 / 60, wie, uit, 0);
    best = Math.min(best, ver(vingertop(1), reik));
  }
  return best;
}

describe('de hand komt echt bij het ding', () => {
  test.each([
    ['knop naast de deur', 0.5, 1.1, 0.2],
    ['knop recht vooruit', 0.45, 1.25, 0],
    ['koeling, hoog', 0.5, 1.65, 0.1],
    ['prullenbakje in de trein', 0.45, 0.7, 0.1],
    ['afval op de vloer', 0.45, 0.04, 0.1],
  ])('%s', (_naam, voor, hoog, opzij) => {
    for (const gebaar of ['drukken', 'pakken'] as const) expect(dichtst(gebaar, voor, hoog, opzij), gebaar).toBeLessThan(0.02);
  });

  test('ook als een kind op de knop drukt', () => {
    expect(dichtst('drukken', 0.4, 1.0, 0.1, drager({ schaal: 0.7 }))).toBeLessThan(0.02);
  });

  test('een ding dat te ver weg is, trekt de arm niet uit elkaar', () => {
    dichtst('drukken', 2.5, 1.1, 0);
    const [elleboog, pols] = [plekVan(BOT.onderarmR, ...plekOpArm(BOVENARM)), plekVan(BOT.handR, ...plekOpArm(BOVENARM + ONDERARM))];
    expect(Math.hypot(...elleboog.map((v, k) => v - pols[k]!))).toBeCloseTo(ONDERARM, 2);
  });
});

test('voor een knop buigt niemand ver voorover, ook niet als die net te ver weg is', () => {
  for (const gebaar of ['drukken', 'pakken'] as const) for (const voor of [0.4, 0.7, 1, 1.4]) {
    dichtst(gebaar, voor, 1.15, 0.3);
    const [hoofd, bekken] = [plekVan(BOT.hoofd, 0, 1.6, 0), plekVan(BOT.bekken, 0, 1, 0)];
    expect(Math.hypot(hoofd[0]! - bekken[0]!, hoofd[2]! - bekken[2]!), `${gebaar} ${voor}`).toBeLessThan(0.3);
  }
});

test('na het drukken hangt de arm weer langs het lijf', () => {
  const h: Personagehouding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'drukken', snelheid: 0 };
  const beweger = maakBeweger(0.4);
  for (let t = 0; t < 2; t += 1 / 60) beweger.beweeg(h, 1 / 60, drager(), uit, 0);
  expect(vingertop(1)[1]).toBeLessThan(0.95);
});

test.each(['dweil', 'grijper', 'kar', 'doek'] as const)(
  'poetsen met een %s gaat zonder sprongen en met voeten op de vloer',
  (gereedschap) => {
    const h: Personagehouding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 };
    const beweger = maakBeweger(0.4);
    const wie = drager({ gereedschap });
    let vorige: number[] | null = null;
    let sprong = 0;
    for (let i = 0; i < 1200; i++) {
      h.gebaar = i % 600 < 60 ? 'staan' : 'schoonmaken';
      beweger.beweeg(h, 1 / 120, wie, uit, 0);
      const nu = [...vingertop(1), ...vingertop(-1), ...plekVan(BOT.stok, 0, 1, 0), ...plekVan(BOT.koffer, 0, 0, 0)];
      if (vorige && gereedschap !== 'kar') sprong = Math.max(sprong, ...nu.map((v, k) => Math.abs(v - vorige![k]!)));
      vorige = nu;
      expect(plekVan(BOT.voetR, 0.09, 0, 0)[1]).toBeLessThan(0.03);
      expect(nu.every(Number.isFinite)).toBe(true);
    }
    expect(sprong).toBeLessThan(0.08);
  },
);
