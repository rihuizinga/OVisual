import { describe, expect, test } from 'vitest';
import { BOT, RUST } from '../vorm/skelet';
import { maakAard } from './aard';
import { maakBeweger, type Personagehouding } from './beweger';
import { plekVan } from './botten';
import { gangtempo, schrede } from './lopen/tempo';
import type { Drager } from './hand/drager';

const uit = new Float32Array(600);
const SEC = 1 / 120;
const punt = (bot: number) => [...plekVan(bot, ...(RUST[bot] as [number, number, number]))];
const graden = (a: number[], b: number[]) => (Math.atan2(a[2]! - b[2]!, a[1]! - b[1]!) * 180) / Math.PI;

/** Hoe ver het rechterbovenbeen naar voren staat, hoe krom de knie is en hoe hoog de heup, in graden en lichaamslengtes. */
function been(schaal: number) {
  const [heup, knie, enkel] = [punt(BOT.bovenbeenR), punt(BOT.onderbeenR), punt(BOT.voetR)];
  const dij = graden(heup, knie);
  return { dij, knie: dij - graden(knie, enkel), heup: punt(BOT.bekken)[1]! / schaal - 0.97, z: enkel[2]! };
}

const drager = (schaal: number, extra: Partial<Drager>): Drager =>
  ({ schaal, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets', ...extra });

/** Eén hele pas, vanaf het neerkomen van rechts, in honderd stukjes. */
function pas(tempo: number, schaal: number, eigen: number, extra: Partial<Drager>) {
  const beweger = maakBeweger(eigen);
  const duur = (schrede(gangtempo(tempo, schaal)) * maakAard(eigen).pas * schaal) / tempo;
  const sec = duur / 100;
  const beelden = Array.from({ length: 500 }, (_, i) => {
    beweger.beweeg({ x: 0, y: 0, z: -i * tempo * sec, hoek: 0, gebaar: 'lopen', snelheid: tempo }, sec, drager(schaal, extra), uit, 0);
    return been(schaal);
  }).slice(200);
  const staat = beelden.map(({ z }, i) => i === 0 || Math.abs(z - beelden[i - 1]!.z) < 0.4 * tempo * sec);
  // Neergekomen: minstens tien stukjes achter elkaar stil.
  const neer = staat.findIndex((nu, i) => nu && i > 0 && !staat[i - 1] && staat.slice(i, i + 10).every(Boolean));
  return beelden.slice(neer, neer + 100);
}

const MENSEN: [string, number, Partial<Drager>][] = [
  ['volwassene', 1, {}],
  ['lang, met dikke jas en rugzak', 1.12, { ruim: 0.06, rugzak: true }],
  ['klein, met schoudertas', 0.9, { zijtas: true }],
  ['tiener met koffer', 0.94, { koffer: true }],
  ['kind', 0.7, {}],
  ['oud, met stok', 0.95, { oud: true, stok: true }],
];

describe.each(MENSEN)('%s', (_, schaal, extra) => {
  test.each([0.8, 1, 1.2, 1.4, 1.6])('loopt bij %s m/s met een bijna recht standbeen en een gewone zwaai', (tempo) => {
    for (const eigen of [0.1, 0.35, 0.6, 0.85]) {
      const beelden = pas(tempo, schaal, eigen, extra);
      expect(beelden.length).toBe(100);
      const knie = (van: number, tot: number) => Math.max(...beelden.slice(van, tot).map((b) => b.knie));
      const wie = `eigen ${eigen}`;
      expect(knie(0, 3), `neerkomen, ${wie}`).toBeLessThan(22);
      expect(knie(3, 25), `opvangen, ${wie}`).toBeLessThan(27);
      expect(knie(28, 42), `staan, ${wie}`).toBeLessThan(17);
      expect(knie(55, 100), `zwaai, ${wie}`).toBeGreaterThan(42);
      expect(knie(55, 100), `zwaai, ${wie}`).toBeLessThan(65);
      expect(Math.max(...beelden.map((b) => b.dij)), `naar voren, ${wie}`).toBeLessThan(39);
      expect(Math.min(...beelden.map((b) => b.dij)), `naar achteren, ${wie}`).toBeGreaterThan(-31);
      expect(Math.min(...beelden.map((b) => b.heup)), `heup, ${wie}`).toBeGreaterThan(-0.1);
    }
  });
});

test('beginnen, een bocht en stoppen gaan zonder door de knieën te zakken', () => {
  for (const schaal of [0.7, 1, 1.12]) for (const eigen of [0.1, 0.6]) {
    const beweger = maakBeweger(eigen);
    const h: Personagehouding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 };
    let [laagst, krom] = [0, 0];
    for (let t = 0; t < 5; t += SEC) {
      h.snelheid = 1.3 * Math.sqrt(schaal) * (t < 1 || t > 4 ? 0 : 1);
      h.gebaar = h.snelheid > 0 ? 'lopen' : 'staan';
      if (t > 2 && t < 3) h.hoek += (Math.PI / 2) * SEC;
      h.x += Math.sin(h.hoek) * h.snelheid * SEC;
      h.z -= Math.cos(h.hoek) * h.snelheid * SEC;
      beweger.beweeg(h, SEC, drager(schaal, {}), uit, 0);
      if (t < 2 || t > 3) krom = Math.max(krom, been(schaal).knie * Math.cos(h.hoek > 1 ? 0 : h.hoek));
      laagst = Math.min(laagst, been(schaal).heup);
    }
    expect(laagst).toBeGreaterThan(-0.12);
    expect(krom).toBeLessThan(75);
  }
});

test.each([0.7, 1, 1.12])('niemand blijft half gehurkt hangen tussen lopen en rennen, schaal %s', (schaal) => {
  const beweger = maakBeweger(0.35);
  let [z, was] = [0, 0];
  /** Loopt drie seconden op deze snelheid en geeft de knie van het standbeen, halverwege alle standen op volgorde. */
  const standbeen = (tempo: number) => {
    const knieën: number[] = [];
    for (let t = 0; t < 3; t += SEC) {
      z -= tempo * SEC;
      beweger.beweeg({ x: 0, y: 0, z, hoek: 0, gebaar: 'lopen', snelheid: tempo }, SEC, drager(schaal, {}), uit, 0);
      const nu = been(schaal);
      if (t > 1 && Math.abs(nu.z - was) < 0.3 * tempo * SEC) knieën.push(nu.knie);
      was = nu.z;
    }
    return knieën.sort((a, b) => a - b)[knieën.length >> 1]!;
  };
  const wortel = Math.sqrt(schaal);
  // Steeds harder: lopen met een recht been, en dan in één keer echt rennen.
  for (const tempo of [2, 2.16, 2.25, 2.3, 2.35, 2.39]) expect(standbeen(tempo * wortel), `${tempo} m/s`).toBeLessThan(10);
  for (const tempo of [2.45, 2.6]) expect(standbeen(tempo * wortel), `${tempo} m/s`).toBeGreaterThan(30);
  // Wie inhoudt, blijft nog even rennen, zodat iemand rond de grens niet heen en weer springt.
  expect(standbeen(2.3 * wortel)).toBeGreaterThan(30);
  expect(standbeen(2.2 * wortel)).toBeLessThan(10);
});
