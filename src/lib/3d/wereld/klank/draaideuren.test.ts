import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { kiesStemmen } from '@/lib/3d/geluid/mix/stemmen';
import { meetLus } from '@/lib/3d/geluid/motor/doorlopend';
import type { Lusbron } from '@/lib/3d/geluid/typen';
import { bouwStationswereld } from '@/lib/3d/station/bouwStationswereld';
import { GEMEENTEDEUREN } from '@/lib/3d/station/delft/gemeentepui/plan';
import { DEUREN } from '@/lib/3d/station/delft/ingang/deuren';
import { maakTrommelmaat } from '@/lib/3d/station/delft/ingang/draaideur/maten';
import { STALLINGDEUREN } from '@/lib/3d/station/delft/stallingpoort/plan';
import { meetSporen } from '@/lib/3d/station/delft/plan';
import kaart from '@/lib/3d/station/delft/testkaart.json';
import type { UitgewerktStation } from '@/lib/3d/station/typen';

const VOL = 1;
const OOR_M = 1.6;
const draaideuren = [...DEUREN, ...GEMEENTEDEUREN, ...STALLINGDEUREN].filter(({ soort }) => soort === 'draai');
let station: UitgewerktStation;
let bronnen: Lusbron[];

beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT')!;
  bronnen = station.geluidsbronnen.filter(({ soort }) => soort === 'draaideur')
    .map(({ x, y, z }) => ({ soort: 'draaideur', plek: { x, y, z }, sterkte: VOL }));
});
afterAll(() => {
  station.opruimen();
  vi.restoreAllMocks();
});

const { naarWereld } = meetSporen(kaart as unknown as Plattegrond)!.stelsel;
/** Welke draaideuren je op deze plek in het station hoort, als ze allemaal op hun hardst draaien. */
const hoorbaar = (v: number, u: number, vloer = 0) => {
  const [x, z] = naarWereld(v, u);
  const metingen = bronnen.map((bron) => meetLus(bron, { plek: { x, y: vloer + OOR_M, z }, hoek: 0 }));
  return { metingen, gekozen: kiesStemmen(metingen, () => false) };
};

test('elke draaideur van Delft klinkt op zijn eigen plek, en draait hoorbaar mee', () => {
  expect(bronnen).toHaveLength(draaideuren.length);
  const bewegend = station.geluidsbronnen.filter(({ soort }) => soort === 'draaideur');
  draaideuren.forEach((deur, i) => {
    const { metingen, gekozen } = hoorbaar(...maakTrommelmaat(deur).midden, deur.y);
    const luidst = metingen.reduce((a, b) => (b.volume > a.volume ? b : a));
    expect(luidst.bron, deur.id).toBe(bronnen[i]);
    expect(gekozen.has(bronnen[i]!), deur.id).toBe(true);
    expect(bewegend[i]!.tempo, deur.id).toBeTypeOf('function');
  });
});

test('waar je ook loopt, er klinken hoogstens drie draaideuren tegelijk, en midden op het plein geen', () => {
  let meeste = 0;
  for (let v = -40; v <= 60; v += 1) {
    for (let u = -110; u <= 40; u += 1) meeste = Math.max(meeste, hoorbaar(v, u).gekozen.size);
  }
  expect(meeste).toBe(3);
  expect(hoorbaar(60, 0).gekozen.size).toBe(0);
});
