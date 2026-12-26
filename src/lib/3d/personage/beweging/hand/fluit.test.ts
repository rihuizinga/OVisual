import { expect, test } from 'vitest';
import type { Gebaar } from '../../../wereld/typen';
import { BOT, FLUITPLEK, POLS } from '../../vorm/skelet';
import { maakBeweger } from '../beweger';
import type { Drager } from './drager';
import { plekVan } from '../botten';
import { KLANKHUIS, KNEEPPLEK, LIPPEN } from './fluit';

const conducteur: Drager = { schaal: 1.04, hoofd: 1.045, oud: false, koffer: false, stok: false, fluit: true, inHand: 'niets' };
const uit = new Float32Array(600);
const ver = (a: readonly number[], b: readonly number[]) => Math.hypot(...a.map((v, k) => v - b[k]!));

/** Speelt een gebaar af en meet elk beeld. */
function speel(gebaar: Gebaar, sec: number, meet: (tijd: number) => void, wie = conducteur) {
  const beweger = maakBeweger(0.3);
  const doe = (nu: Gebaar) => beweger.beweeg({ x: 4, y: 1, z: 2, hoek: 0.8, gebaar: nu, snelheid: 0 }, 1 / 60, wie, uit, 0);
  doe('staan');
  for (let t = 1 / 60; t <= sec; t += 1 / 60) {
    doe(gebaar);
    meet(t);
  }
}

test.each([0, 0.05])('de fluit zit tussen duim en wijsvinger, met het mondstuk tussen de lippen (buik van %d m)', (bol) => {
  let [greep, mond] = [9, 9];
  const meet = () => {
    greep = ver(plekVan(BOT.handR, ...KNEEPPLEK), plekVan(BOT.stok, ...KLANKHUIS));
    mond = ver(plekVan(BOT.hoofd, ...LIPPEN), plekVan(BOT.stok, ...FLUITPLEK));
  };
  speel('fluiten', 1, meet, { ...conducteur, bol });
  expect(greep).toBeLessThan(0.004);
  expect(mond).toBeLessThan(0.004);
});

test('de arm gaat in ruim een halve seconde omhoog, zonder schok', () => {
  const hoog: number[] = [];
  speel('zwaaien', 1.5, () => hoog.push(plekVan(BOT.handL, -POLS[0], POLS[1], POLS[2])[1]));
  const top = Math.max(...hoog);
  const op = hoog.findIndex((y) => y > top - 0.03) / 60;
  expect(op).toBeGreaterThan(0.4);
  expect(op).toBeLessThan(0.65);
  expect(Math.max(...hoog.slice(1).map((y, i) => y - hoog[i]!))).toBeLessThan(0.08);
});
