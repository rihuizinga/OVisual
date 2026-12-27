import { expect, test } from 'vitest';
import { BOT, BOVENARM, ONDERARM, plekOpArm, RUST } from '../../vorm/skelet';
import { maakBeweger } from '../beweger';
import { plekVan } from '../botten';
import { maakBaliewerk, type Baliebezoek } from './balie';

const TOP = plekOpArm(BOVENARM + ONDERARM + 0.168);
const [SEC, BLAD] = [1 / 60, 0.74];
const uit = new Float32Array(600);

/** Laat iemand op x = 3 achter een balie werken die naar +z kijkt, en meet elk beeld de vingertoppen en waar de neus heen wijst. */
function werk(schaal: number, bezoek?: Baliebezoek, sec = 4) {
  const balie = maakBaliewerk({ x: 3, y: 0, z: 1, hoek: Math.PI, blad: BLAD }, 7);
  const beweger = maakBeweger(0.4);
  const drager = { schaal, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
  const beeld = (wat?: Baliebezoek) => {
    const houding = balie.volg(SEC, wat);
    beweger.beweeg(houding, SEC, drager, uit, 0);
    const [hx, hy, hz] = RUST[BOT.hoofd]!;
    const [nek, neus] = [plekVan(BOT.hoofd, hx, hy, hz), plekVan(BOT.hoofd, hx, hy, hz - 1)];
    return {
      toppen: [-1, 1].map((kant) => plekVan(kant < 0 ? BOT.vingertopL : BOT.vingertopR, TOP[0] * kant, TOP[1], TOP[2])),
      opzij: neus[0] - nek[0],
      omhoog: neus[1] - nek[1],
      houding: { ...houding },
    };
  };
  for (let t = 0; t < 2; t += SEC) beeld();
  return Array.from({ length: Math.round(sec / SEC) }, () => beeld(bezoek));
}

test.each([0.92, 1, 1.08])('bij schaal %f typt iemand op het toetsenbord, nooit door het blad', (schaal) => {
  const beelden = werk(schaal);
  for (const { toppen } of beelden) {
    for (const [x, y, z] of toppen) {
      expect(y).toBeGreaterThan(BLAD + 0.005);
      expect(y).toBeLessThan(BLAD + 0.07);
      expect(Math.abs(x! - 3)).toBeLessThan(0.2);
      expect(Math.abs(z! - 1.44)).toBeLessThan(0.06);
    }
  }
  // De handen staan niet stil, en maken geen sprongen.
  const xen = beelden.map(({ toppen }) => toppen[1]![0]);
  expect(Math.max(...xen) - Math.min(...xen)).toBeGreaterThan(0.01);
  xen.slice(1).forEach((x, i) => expect(Math.abs(x - xen[i]!)).toBeLessThan(0.02));
});

test('komt er bezoek, dan kijkt iemand op en opzij, en knikt een keer', () => {
  const omhoog = werk(1)[0]!.omhoog;
  const beelden = werk(1, { bezoek: { x: 4, y: 0, z: 2.5 } });
  const eind = beelden.at(-1)!;
  expect(eind.omhoog).toBeGreaterThan(omhoog + 0.15);
  expect(eind.opzij).toBeGreaterThan(0.3);
  // Na het opkijken gaat het hoofd één keer duidelijk naar beneden en weer terug.
  const na = beelden.slice(24).map((b) => b.omhoog);
  const laagst = na.indexOf(Math.min(...na));
  expect(laagst * SEC).toBeLessThan(0.8);
  expect(eind.omhoog - na[laagst]!).toBeGreaterThan(0.12);
  expect(werk(1, { bezoek: { x: 2, y: 0, z: 2.5 } }).at(-1)!.opzij).toBeLessThan(-0.3);
});

test('wie praat houdt de handen boven het blad, en zonder bezoek praat niemand', () => {
  for (const { toppen, houding } of werk(1, { bezoek: { x: 3, y: 0, z: 2.5 }, praat: true }, 6)) {
    for (const [, y] of toppen) expect(y).toBeGreaterThan(BLAD + 0.005);
    expect(houding.gebaar).toBe('praten');
  }
  expect(werk(1, { praat: true }, 0.1).at(-1)!.houding.gebaar).toBe('zitten');
});
