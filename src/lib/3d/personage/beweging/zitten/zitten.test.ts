import { describe, expect, test } from 'vitest';
import { BOT, KNOKKELS, RUST } from '../../vorm/skelet';
import { maakBeweger, type Personagehouding } from '../beweger';
import { plekVan } from '../botten';
import type { Drager } from '../hand/drager';
import { RAND_M, type Zitvlak } from './zitten';

const uit = new Float32Array(600);
const SEC = 1 / 60;
const drager = (schaal: number): Drager => ({ schaal, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' });
const punt = (bot: number) => [...plekVan(bot, ...(RUST[bot] as [number, number, number]))] as [number, number, number];
const EIGEN = [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95];

/** Gaat vanuit staan zitten; geeft elk beeld de plek van heup, enkels en knokkels. */
function gaZitten(zitvlak: Zitvlak | undefined, schaal: number, eigen: number, sec = 4) {
  const beweger = maakBeweger(eigen);
  const h: Personagehouding = { x: 0, y: 0, z: zitvlak?.hangt ? 0 : -0.6, hoek: 0, gebaar: 'staan', snelheid: 0 };
  const beelden = [];
  for (let t = 0; t < sec; t += SEC) {
    const zit = t > 0.5;
    beweger.beweeg({ ...h, ...(zit && { z: 0, zit }), ...(zitvlak && zit && { zitvlak }) }, SEC, drager(schaal), uit, 0);
    beelden.push({
      heup: punt(BOT.bekken),
      voeten: [punt(BOT.voetL), punt(BOT.voetR)],
      handen: ([[BOT.handL, -1], [BOT.handR, 1]] as const).map(([bot, kant]) => {
        const [x, y, z] = KNOKKELS;
        return [...plekVan(bot, kant * x, y, z)];
      }),
    });
  }
  return beelden;
}

describe.each([['trede', 0.18], ['rand', 0.34], ['sokkel', 0.5]])('zitten op een %s van %f m', (_, hoog) => {
  test.each([0.68, 1, 1.1])('bij schaal %f: op het zitvlak, benen ervoor, handen er niet in', (schaal) => {
    for (const eigen of EIGEN) {
      const { heup, voeten, handen } = gaZitten({ hoog }, schaal, eigen).at(-1)!;
      expect(heup[1]).toBeGreaterThan(hoog + 0.05 * schaal);
      expect(heup[1]).toBeLessThan(hoog + 0.2 * schaal);
      for (const [, y, z] of voeten) {
        expect(z).toBeLessThan(-RAND_M);
        expect(y).toBeGreaterThan(0.08 * schaal);
      }
      for (const [, y, z] of handen) if (z! > -RAND_M) expect(y).toBeGreaterThan(hoog);
    }
  });
});

describe('zitten op een kade', () => {
  test.each([0.68, 1, 1.1])('bij schaal %f: eerst zakken, dan pas de voeten over de rand', (schaal) => {
    for (const eigen of EIGEN) {
      const beelden = gaZitten({ hoog: 0, hangt: true }, schaal, eigen);
      for (const { heup, voeten } of beelden) for (const [, y, z] of voeten) {
        // Zolang iemand hoog is, staan beide voeten nog op de kade.
        if (heup[1] > 0.6 * schaal) expect(z).toBeGreaterThan(-RAND_M);
        if (z > -RAND_M + 0.03) expect(y).toBeGreaterThan(0.07 * schaal);
      }
      const { heup, voeten } = beelden.at(-1)!;
      expect(heup[1]).toBeLessThan(0.2);
      for (const [, y] of voeten) expect(y).toBeLessThan(-0.2 * schaal);
    }
  });
});

test('op een gewone stoel verandert er niets', () => {
  const [stoel, zelfde] = [gaZitten(undefined, 1, 0.3).at(-1)!, gaZitten({ hoog: 0.46 }, 1, 0.3).at(-1)!];
  expect(stoel.heup[1]).toBeCloseTo(0.46 + 0.095, 1);
  expect(zelfde.heup[1]).toBeCloseTo(stoel.heup[1], 1);
});

test('opstaan van een sokkel eindigt gewoon rechtop, zonder schok', () => {
  for (const zitvlak of [{ hoog: 0.3 }, { hoog: 0, hangt: true }]) {
    const beweger = maakBeweger(0.3);
    const h: Personagehouding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 };
    let was: number[] | null = null;
    for (let t = 0; t < 6; t += SEC) {
      beweger.beweeg(t < 3 ? { ...h, zit: true, zitvlak } : { ...h, z: zitvlak.hangt ? 0 : -0.6 }, SEC, drager(1), uit, 0);
      const heup = punt(BOT.bekken);
      if (was && t > 1) expect(Math.hypot(...heup.map((v, k) => v - was![k]!))).toBeLessThan(0.05);
      was = heup;
    }
    expect(was![1]).toBeGreaterThan(0.85);
  }
});
